import React from "react";
import { Box, Text } from "ink";
import { getMascot, getMascotTheme } from "@/lib/mascots/index";
import { useAnimation } from "@/hooks/use-animation";

export interface MascotSpriteProps {
  mascotId?: string;
  themeId?: string;
  state?: "idle" | "talking";
}

// Characters considered "eyes" — rendered in the eyes color
const EYE_CHARS = new Set(["o", "O", "^", "-", ".", "0"]);
// Characters considered "extra" (tail, antenna, wavy) — rendered in extra color
const EXTRA_CHARS = new Set(["/", "\\", "~", "|", "_", "=", "+"]);

export const MascotSprite = ({
  mascotId,
  themeId,
  state = "idle",
}: MascotSpriteProps) => {
  const mascot = getMascot(mascotId);
  const theme = getMascotTheme(themeId);

  const frames = state === "talking" ? mascot.talking : mascot.idle;
  const fps = state === "talking" ? 6 : 2;

  const frameIndex = useAnimation({ intervalMs: Math.round(1000 / fps) });
  const frame = frames[frameIndex % frames.length];

  return (
    <Box flexDirection="column" width={8}>
      {frame.map((line, lineIdx) => (
        <Box key={lineIdx} flexDirection="row">
          {line.split("").map((ch, chIdx) => {
            if (ch === " ") {
              return <Text key={chIdx}> </Text>;
            }
            if (EYE_CHARS.has(ch)) {
              return <Text key={chIdx} color={theme.eyes}>{ch}</Text>;
            }
            if (EXTRA_CHARS.has(ch)) {
              return <Text key={chIdx} color={theme.extra}>{ch}</Text>;
            }
            return <Text key={chIdx} color={theme.body}>{ch}</Text>;
          })}
        </Box>
      ))}
    </Box>
  );
};
