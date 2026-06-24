import type { MascotDef } from "./index";

// Ghost — 5 lines tall, 8 chars wide
// Idle: bobs up and down (shift body, wavy bottom)
// Talking: mouth opens, body wobbles

export const ghost: MascotDef = {
  idle: [
    // frame 0 — up position
    [
      "  .-.  ",
      " (o o) ",
      "  )=(  ",
      " /\\_/\\ ",
      "       ",
    ],
    // frame 1 — down position
    [
      "       ",
      "  .-.  ",
      " (o o) ",
      "  )=(  ",
      " /\\_/\\ ",
    ],
    // frame 2 — up again, wink
    [
      "  .-.  ",
      " (o -) ",
      "  )=(  ",
      " /\\_/\\ ",
      "       ",
    ],
  ],
  talking: [
    // frame 0 — mouth small
    [
      "  .-.  ",
      " (o o) ",
      "  )o(  ",
      " /\\_/\\ ",
      "       ",
    ],
    // frame 1 — mouth open
    [
      "  .-.  ",
      " (^ ^) ",
      "  )O(  ",
      " /~~~\\ ",
      "       ",
    ],
    // frame 2 — wobble
    [
      "  .~.  ",
      " (o o) ",
      "  )0(  ",
      " /\\_/\\ ",
      "       ",
    ],
  ],
  thinking: [
    // frame 0 — floating sideways, pondering
    [
      "   .-.  ",
      "  (o o) ",
      "   )=(  ",
      "  /\\_/\\ ",
      "        ",
    ],
    // frame 1 — eyes up, thinking
    [
      "  .-.  ",
      " (^ ^) ",
      "  )=(  ",
      " /\\_/\\ ",
      "       ",
    ],
    // frame 2 — slow bob
    [
      "       ",
      "  .-.  ",
      " (o o) ",
      "  )=(  ",
      " /\\_/\\ ",
    ],
  ],
};
