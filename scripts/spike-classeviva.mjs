#!/usr/bin/env node
// scripts/spike-classeviva.mjs — Step 0 di PIANO.md
//
// Cosa fa: login a Classeviva con le TUE credenziali, legge (sola lettura) alcuni endpoint,
// e salva in docs/fixtures/ SOLO versioni sanitizzate + un report sulla struttura dei dati.
//
// Garanzie:
//  - password chiesta a terminale (input nascosto): niente argomenti, niente variabili d'ambiente
//  - password e token non vengono mai scritti su disco né stampati
//  - le risposte originali (raw) non vengono mai scritte su disco
//  - prima di scrivere ogni file, un controllo cerca nei dati sanitizzati i tuoi dati personali
//    (username, nome, cognome, codice fiscale, ecc.) e BLOCCA la scrittura se ne trova
//
// Uso:  node scripts/spike-classeviva.mjs        (Node 18+)
// Poi: RILEGGI i file in docs/fixtures/ prima di condividerli.

import readline from 'node:readline';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = (process.env.CVV_BASE_URL ?? 'https://web.spaggiari.eu/rest/v1').replace(/\/$/, '');
// Valori usati dalla community (app Android); da verificare, possono essere obsoleti.
const API_KEY = 'Tg1NWEwNGIgIC0K';
const USER_AGENT = 'CVVS/std/4.2.3 Android/10';
const OUT_DIR = path.resolve(process.env.CVV_OUT_DIR ?? 'docs/fixtures');
const DATE_SHIFT_DAYS = -364; // multiplo di 7: mantiene il giorno della settimana

// ---------- input da terminale (password nascosta) ----------
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: Boolean(process.stdin.isTTY),
});
let muted = false;
rl._writeToOutput = (s) => {
  if (!muted) rl.output.write(s);
};
const lines = rl[Symbol.asyncIterator]();
async function ask(question, hidden = false) {
  process.stdout.write(question);
  muted = hidden;
  const { value } = await lines.next();
  muted = false;
  if (hidden) process.stdout.write('\n');
  return (value ?? '').trim();
}

// ---------- sanitizzazione ----------
const SENSITIVE_KEY =
  /(first|last|full)?name$|^name$|fiscal|birth|mail|phone|tel$|address|indir|city|^prov|^ident$|token|pass|^uid$|teacher|docente|author|^school|^sch[A-Z]|miur|avatar|url$|link$|hash|^classDesc$/i;
const FREE_TEXT_KEY =
  /^(notes|notesForFamily|evtText|text|title|body|message|content|annotation|descrizione|argomento)$|reason|motiv|^note/i;
const ID_KEY = /(^id$|[a-z]Id$)/;

function makeSanitizer(secrets) {
  const idMap = new Map();
  const nextId = () => 1000 + idMap.size;
  const mapId = (v) => {
    const k = String(v);
    if (!idMap.has(k)) idMap.set(k, nextId());
    return idMap.get(k);
  };
  const shiftDate = (s) =>
    s.replace(/^(\d{4})-(\d{2})-(\d{2})/, (_, y, m, d) => {
      const t = Date.UTC(Number(y), Number(m) - 1, Number(d)) + DATE_SHIFT_DAYS * 86400000;
      return new Date(t).toISOString().slice(0, 10);
    });

  function walk(value, key = '') {
    if (Array.isArray(value)) return value.map((v) => walk(v, key));
    if (value && typeof value === 'object') {
      const out = {};
      for (const [k, v] of Object.entries(value)) out[k] = walk(v, k);
      return out;
    }
    if (value === null || typeof value === 'boolean') return value;
    if (typeof value === 'number') return ID_KEY.test(key) ? mapId(value) : value;
    if (typeof value === 'string') {
      if (SENSITIVE_KEY.test(key)) return `[REDACTED:${key}]`;
      if (FREE_TEXT_KEY.test(key)) return value ? '[testo rimosso]' : '';
      if (ID_KEY.test(key) && /^\d+$/.test(value)) return String(mapId(value));
      if (/^\d{4}-\d{2}-\d{2}/.test(value)) return shiftDate(value);
      return value;
    }
    return value;
  }

  function leakCheck(sanitized) {
    const text = JSON.stringify(sanitized).toLowerCase();
    return secrets.filter((s) => s.length >= 3 && text.includes(s.toLowerCase()));
  }

  return { walk, leakCheck };
}

// ---------- forma dei dati (solo chiavi e tipi) ----------
function shapeOf(value, prefix = '$', acc = new Map()) {
  const type = Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value;
  if (!acc.has(prefix)) acc.set(prefix, new Set());
  acc.get(prefix).add(type);
  if (Array.isArray(value)) value.slice(0, 20).forEach((v) => shapeOf(v, `${prefix}[]`, acc));
  else if (value && typeof value === 'object')
    for (const [k, v] of Object.entries(value)) shapeOf(v, `${prefix}.${k}`, acc);
  return acc;
}
const shapeToObject = (acc) => Object.fromEntries([...acc].map(([p, t]) => [p, [...t].sort()]));

// ---------- HTTP ----------
const baseHeaders = {
  'Content-Type': 'application/json',
  'User-Agent': USER_AGENT,
  'Z-Dev-Apikey': API_KEY,
};
async function http(method, url, { headers = {}, body } = {}) {
  const res = await fetch(url, {
    method,
    headers: { ...baseHeaders, ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* risposta non JSON */
  }
  return { status: res.status, json };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ymd = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

// ---------- main ----------
async function main() {
  console.log('Spike Classeviva — sola lettura. Password mai salvata.\n');
  const uid = await ask('Username Classeviva (es. S1234567X): ');
  const pass = await ask('Password (input nascosto): ', true);
  rl.close();
  if (!uid || !pass) throw new Error('Username e password sono obbligatori.');

  // 1) LOGIN — formato del body da verificare con questo spike
  const login = await http('POST', `${BASE}/auth/login`, { body: { ident: null, pass, uid } });
  if (login.status !== 200 || !login.json?.token) {
    console.error(`Login fallito (HTTP ${login.status}). Controlla le credenziali o se l'API è cambiata.`);
    process.exitCode = 1;
    return;
  }
  const { token, ident, firstName, lastName, expire } = login.json;
  const studentId = String(ident ?? uid).replace(/\D/g, ''); // da verificare: solo cifre
  const auth = { 'Z-Auth-Token': token };

  const now = new Date();
  const y = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  const [begin, end] = [`${y}0901`, `${y + 1}0630`];

  const endpoints = [
    { name: 'cards', paths: [`/students/${studentId}/cards`] },
    { name: 'grades', paths: [`/students/${studentId}/grades`] },
    { name: 'subjects', paths: [`/students/${studentId}/subjects`] },
    { name: 'periods', paths: [`/students/${studentId}/periods`] },
    { name: 'absences', paths: [`/students/${studentId}/absences/details`, `/students/${studentId}/absences/details/${begin}/${end}`] },
    { name: 'agenda', paths: [`/students/${studentId}/agenda/all/${begin}/${end}`] },
    { name: 'calendar', paths: [`/students/${studentId}/calendar/all`] },
    { name: 'lessons_today', paths: [`/students/${studentId}/lessons/today`] },
  ];

  // 2) FETCH (raw solo in memoria)
  const raw = {};
  const report = {
    generatedAt: new Date().toISOString(),
    baseUrl: BASE,
    login: {
      status: login.status,
      shape: shapeToObject(shapeOf(login.json)),
      tokenLifetimeMinutes: expire ? Math.round((Date.parse(expire) - Date.now()) / 60000) : null,
    },
    endpoints: [],
    classHints: [],
  };
  for (const ep of endpoints) {
    let result = null;
    let used = null;
    for (const p of ep.paths) {
      await sleep(300);
      const r = await http('GET', `${BASE}${p}`, { headers: auth });
      result = r;
      used = p;
      if (r.status >= 200 && r.status < 300) break;
    }
    const pattern = used.replace(studentId, '{studentId}').replace(/\d{8}/g, '{yyyymmdd}');
    report.endpoints.push({ name: ep.name, path: pattern, status: result.status });
    if (result.status >= 200 && result.status < 300 && result.json) raw[ep.name] = result.json;
    console.log(`  ${ep.name.padEnd(14)} HTTP ${result.status}`);
  }

  // 3) Indizi su come ricavare scuola/classe (solo percorsi delle chiavi)
  for (const [name, json] of [['login', login.json], ...Object.entries(raw)]) {
    for (const p of shapeOf(json).keys()) if (/class|scuola|school|sch[A-Z]|miur/i.test(p)) report.classHints.push(`${name}: ${p}`);
  }

  // 4) Sanitizza + controllo perdite + scrittura
  const cardsRaw = raw.cards?.cards?.[0] ?? {};
  const secrets = [uid, ident, firstName, lastName, studentId, token, pass, cardsRaw.fiscalCode, cardsRaw.schName, cardsRaw.schCity, cardsRaw.usrId]
    .filter((v) => v !== undefined && v !== null)
    .map(String);
  const { walk, leakCheck } = makeSanitizer(secrets);

  await mkdir(OUT_DIR, { recursive: true });
  const blocked = [];
  for (const [name, json] of Object.entries(raw)) {
    const clean = walk(json);
    const leaks = leakCheck(clean);
    if (leaks.length) {
      blocked.push(name);
      console.error(`  ⚠ ${name}: dati personali ancora presenti (${leaks.length}). File NON scritto.`);
      continue;
    }
    report.endpoints.find((e) => e.name === name).shape = shapeToObject(shapeOf(clean));
    await writeFile(path.join(OUT_DIR, `${name}.sample.json`), JSON.stringify(clean, null, 2));
  }
  const reportLeaks = leakCheck(report);
  if (reportLeaks.length) {
    console.error('  ⚠ Il report contiene dati personali. Report NON scritto.');
    process.exitCode = 1;
    return;
  }
  await writeFile(path.join(OUT_DIR, '_report.json'), JSON.stringify(report, null, 2));

  console.log(`\nFatto. File in ${OUT_DIR}`);
  if (blocked.length) console.log(`Bloccati per sicurezza: ${blocked.join(', ')}`);
  console.log('PRIMA DI CONDIVIDERLI: rileggi i file a mano e cerca nomi, cognomi, scuola, città, date che ti identificano.');
}

main().catch((e) => {
  console.error('Errore:', e.message);
  process.exitCode = 1;
});
