import { vi } from "vitest";
import React from "react";

vi.mock("@/app/globals.css", () => ({}));

vi.mock("next/image", () => ({
  default: (props: { src?: string; alt?: string; [key: string]: unknown }) => {
    return React.createElement("img", props);
  },
}));
