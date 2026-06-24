import type { MascotDef } from "./index";

// Robot — 5 lines tall, 8 chars wide
// Idle: LED eyes blink, antenna sways
// Talking: screen flickers, antenna spins

export const robot: MascotDef = {
  idle: [
    // frame 0 — normal
    [
      "  _|_  ",
      " [o.o] ",
      " |___| ",
      " /| |\\ ",
      "  | |  ",
    ],
    // frame 1 — blink
    [
      "  _|_  ",
      " [-.-] ",
      " |___| ",
      " /| |\\ ",
      "  | |  ",
    ],
    // frame 2 — antenna sway
    [
      "  _/   ",
      " [o.o] ",
      " |___| ",
      " /| |\\ ",
      "  | |  ",
    ],
  ],
  talking: [
    // frame 0 — mouth off
    [
      "  _|_  ",
      " [o.o] ",
      " |___| ",
      " /| |\\ ",
      "  | |  ",
    ],
    // frame 1 — mouth on (bottom bar lit)
    [
      "  _|_  ",
      " [^.^] ",
      " |=__| ",
      " /| |\\ ",
      "  | |  ",
    ],
    // frame 2 — antenna spin
    [
      "  _-   ",
      " [O.O] ",
      " |=__| ",
      " /| |\\ ",
      "  | |  ",
    ],
  ],
  thinking: [
    // frame 0 — screen scanning
    [
      "  _|_  ",
      " [O.O] ",
      " |___| ",
      " /| |\\ ",
      "  | |  ",
    ],
    // frame 1 — antenna searching
    [
      "  _\\   ",
      " [o.o] ",
      " |___| ",
      " /| |\\ ",
      "  | |  ",
    ],
    // frame 2 — processing
    [
      "  _|_  ",
      " [-.-] ",
      " |=__| ",
      " /| |\\ ",
      "  | |  ",
    ],
  ],
};
