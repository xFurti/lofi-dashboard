import { cat } from "./cat";
import { robot } from "./robot";
import { ghost } from "./ghost";
import { duck } from "./duck";

export interface MascotDef {
  // Each state is an array of frames; each frame is an array of strings (one per line)
  idle: string[][];
  talking: string[][];
  thinking?: string[][]; // plays when AI is loading (before response arrives)
}

export interface MascotTheme {
  body: string;   // main character color
  eyes: string;   // accent detail (eyes, LEDs, etc.)
  extra: string;  // secondary detail (tail, antenna, wavy bits)
}

export type MascotId = "cat" | "robot" | "ghost" | "duck";
export type MascotThemeId = "dracula" | "nord" | "gruvbox" | "monochrome";

const MASCOTS: Record<MascotId, MascotDef> = { cat, robot, ghost, duck };

const THEMES: Record<MascotThemeId, MascotTheme> = {
  dracula: {
    body: "#bd93f9",
    eyes: "#50fa7b",
    extra: "#ff79c6",
  },
  nord: {
    body: "#88c0d0",
    eyes: "#a3be8c",
    extra: "#81a1c1",
  },
  gruvbox: {
    body: "#d79921",
    eyes: "#8ec07c",
    extra: "#fe8019",
  },
  monochrome: {
    body: "#ffffff",
    eyes: "#ffffff",
    extra: "#888888",
  },
};

export function getMascot(id?: string): MascotDef {
  return MASCOTS[(id as MascotId) ?? "cat"] ?? MASCOTS.cat;
}

export function getMascotTheme(id?: string): MascotTheme {
  return THEMES[(id as MascotThemeId) ?? "dracula"] ?? THEMES.dracula;
}

export const MASCOT_WIDTH = 8; // reserved column width in the companion panel
