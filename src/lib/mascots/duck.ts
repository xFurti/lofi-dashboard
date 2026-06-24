import type { MascotDef } from "./index";

// Duck — 5 lines tall, 8 chars wide
// Idle: head tilt, tail wag
// Talking: beak opens (quack!)

export const duck: MascotDef = {
  idle: [
    // frame 0 — normal
    [
      "  .--. ",
      " ( o > ",
      "  '--' ",
      "  |||  ",
      " =====  ",
    ],
    // frame 1 — head tilt left
    [
      " .--.  ",
      "( o >  ",
      " '--'  ",
      "  |||  ",
      " =====  ",
    ],
    // frame 2 — tail wag
    [
      "  .--. ",
      " ( o > ",
      "  '--' ",
      "  ||/  ",
      " =====  ",
    ],
  ],
  talking: [
    // frame 0 — beak slightly open
    [
      "  .--. ",
      " ( o > ",
      "  '--' ",
      "  |||  ",
      " =====  ",
    ],
    // frame 1 — quack (beak open)
    [
      "  .--. ",
      " ( ^ > ",
      "  '==' ",
      "  |||  ",
      " =====  ",
    ],
    // frame 2 — quack wide
    [
      "  .--. ",
      " ( ^ >>",
      "  '--' ",
      "  ||/  ",
      " =====  ",
    ],
  ],
  thinking: [
    // frame 0 — head tilted, thinking
    [
      " .--.  ",
      "( o >  ",
      " '--'  ",
      "  |||  ",
      " =====  ",
    ],
    // frame 1 — looking up
    [
      "  .--. ",
      " ( O > ",
      "  '--' ",
      "  |||  ",
      " =====  ",
    ],
    // frame 2 — slow nod
    [
      "  .--. ",
      " ( o > ",
      "  '--' ",
      "  |||  ",
      " =====  ",
    ],
  ],
};
