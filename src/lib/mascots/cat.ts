import type { MascotDef } from "./index";

// Cat — 5 lines tall, 8 chars wide
// Idle: slow blink cycle (eyes open → blink → eyes open + tail twitch)
// Talking: mouth animates (closed → open → wide)

export const cat: MascotDef = {
  idle: [
    // frame 0 — eyes open
    [
      " /\\_/\\ ",
      "( o.o )",
      " > ^ < ",
      "  ||| ",
      "       ",
    ],
    // frame 1 — blinking
    [
      " /\\_/\\ ",
      "( -.- )",
      " > ^ < ",
      "  ||| ",
      "       ",
    ],
    // frame 2 — eyes open, tail twitch
    [
      " /\\_/\\ ",
      "( o.o )",
      " > ^ < ",
      "  ||/  ",
      "       ",
    ],
  ],
  talking: [
    // frame 0 — mouth closed, ears up
    [
      " /\\_/\\ ",
      "( o.o )",
      " > w < ",
      "  ||| ",
      "       ",
    ],
    // frame 1 — mouth open
    [
      " /\\_/\\ ",
      "( ^.^ )",
      " > v < ",
      "  ||| ",
      "       ",
    ],
    // frame 2 — mouth wide, ears perk
    [
      " /\\_/\\ ",
      "( OwO )",
      " > w < ",
      "  ||/  ",
      "       ",
    ],
  ],
  thinking: [
    // frame 0 — ears forward, eyes wide
    [
      " /\\_/\\ ",
      "( O.O )",
      " > ^ < ",
      "  ||| ",
      "       ",
    ],
    // frame 1 — looking up
    [
      " /\\_/\\ ",
      "( o.o )",
      " > ^ < ",
      "  ||| ",
      "  ...  ",
    ],
    // frame 2 — tail still, pondering
    [
      " /\\_/\\ ",
      "( -.- )",
      " > ^ < ",
      "  ||| ",
      "  ...  ",
    ],
  ],
};
