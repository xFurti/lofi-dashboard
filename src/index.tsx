import "dotenv/config";
import React from "react";
import { render, Box, Text } from "ink";
import { ThemeProvider, useTheme } from "@/components/ui/theme-provider";
import { draculaTheme } from "@/lib/terminal-themes/dracula";
import { Spinner } from "@/components/ui/spinner";
import { BarChart } from "@/components/ui/bar-chart";
import { useCompanion } from "@/lib/useCompanion";
import { useGitStats } from "@/lib/useGitStats";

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

function StatistichePanel() {
  const theme = useTheme();
  const { stats, loading } = useGitStats();
  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={theme.colors.accent}
      paddingX={1}
      width="50%"
    >
      <Text color={theme.colors.accent} bold>
        Statistiche
      </Text>
      {loading || !stats ? (
        <Box marginTop={1}>
          <Spinner label="Caricamento statistiche..." color={theme.colors.foreground} />
        </Box>
      ) : (
        <Box flexDirection="column" marginTop={1} gap={1}>
          <BarChart
            data={stats.commitPerGiorno}
            width={34}
            title="Commit (7gg)"
          />
          <Text color={theme.colors.mutedForeground}>
            Totale: {stats.totalCommit} commit · {stats.totalFile} file
          </Text>
          <Box flexDirection="column">
            <Text color={theme.colors.primary} bold>
              Linguaggi
            </Text>
            {stats.lingue.map((l) => (
              <Text key={l.label} color={theme.colors.foreground}>
                {l.label}: {l.value}
              </Text>
            ))}
          </Box>
          {stats.ultimiCommit.length > 0 && (
            <Box flexDirection="column">
              <Text color={theme.colors.primary} bold>
                Ultimi commit
              </Text>
              {stats.ultimiCommit.slice(0, 3).map((c, i) => (
                <Text key={i} color={theme.colors.foreground}>
                  {c}
                </Text>
              ))}
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}

function App() {
  const theme = useTheme();
  return (
    <Box flexDirection="column" padding={1} gap={1}>
      <Box flexDirection="row" gap={1}>
        <CompanionPanel />
        <StatistichePanel />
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
