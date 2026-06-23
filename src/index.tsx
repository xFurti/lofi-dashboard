import "dotenv/config";
import React from "react";
import { render, Box, Text } from "ink";
import { ThemeProvider, useTheme } from "@/components/ui/theme-provider";
import { draculaTheme } from "@/lib/terminal-themes/dracula";
import { Spinner } from "@/components/ui/spinner";
import { useCompanion } from "@/lib/useCompanion";

function CompanionPanel() {
  const theme = useTheme();
  const { loading, message } = useCompanion();
  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={theme.colors.primary}
      paddingX={1}
      width="50%"
    >
      <Text color={theme.colors.accent} bold>
        AI Desk Companion
      </Text>
      <Box marginTop={1}>
        {loading ? (
          <Spinner label="L'AI sta pensando..." color={theme.colors.foreground} />
        ) : (
          <Text color={theme.colors.foreground}>{message}</Text>
        )}
      </Box>
    </Box>
  );
}

function App() {
  const theme = useTheme();
  return (
    <Box flexDirection="column" padding={1} gap={1}>
      <Box flexDirection="row" gap={1}>
        <CompanionPanel />
        <Box
          borderStyle="round"
          borderColor={theme.colors.accent}
          paddingX={1}
          width="50%"
        >
          <Text color={theme.colors.accent} bold>
            Statistiche
          </Text>
          <Text dimColor> (placeholder — grafici in futuro)</Text>
        </Box>
      </Box>
      <Box borderStyle="round" borderColor={theme.colors.border} paddingX={1}>
        <Text color={theme.colors.border} bold>
          Zen Pomodoro
        </Text>
        <Text dimColor> (placeholder — progress bar in futuro)</Text>
      </Box>
    </Box>
  );
}

render(
  <ThemeProvider theme={draculaTheme}>
    <App />
  </ThemeProvider>
);
