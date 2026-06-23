import "dotenv/config";
import React, { useState } from "react";
import { render, Box, Text } from "ink";
import { ThemeProvider, useTheme } from "@/components/ui/theme-provider";
import { draculaTheme } from "@/lib/terminal-themes/dracula";
import { Spinner } from "@/components/ui/spinner";
import { BarChart } from "@/components/ui/bar-chart";
import { Timer } from "@/components/ui/timer";
import { useInput } from "@/hooks/use-input";
import { useChat } from "@/lib/useChat";
import { useGitStats } from "@/lib/useGitStats";
import { useClock } from "@/lib/useClock";

function CompanionPanel() {
  const theme = useTheme();
  const { messages, loading, send } = useChat();
  const [input, setInput] = useState("");

  useInput((input, key) => {
    if (key.return && input.trim()) {
      send(input);
      setInput("");
    } else if (key.backspace || key.delete) {
      setInput((s) => s.slice(0, -1));
    } else if (key.escape) {
      setInput("");
    } else if (
      input &&
      !key.ctrl &&
      !key.meta &&
      !key.upArrow &&
      !key.downArrow &&
      !key.leftArrow &&
      !key.rightArrow &&
      !key.tab &&
      !key.return
    ) {
      setInput((s) => s + input);
    }
  });

  const visibili = messages.slice(-4);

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
      <Box flexDirection="column" marginTop={1} gap={0}>
        {visibili.length === 0 && loading && (
          <Spinner label="L'AI sta pensando..." color={theme.colors.foreground} />
        )}
        {visibili.map((m, i) => (
          <Text
            key={i}
            color={m.role === "user" ? theme.colors.info : theme.colors.foreground}
            wrap="truncate"
          >
            {m.role === "user" ? "> " : ""}
            {m.text}
          </Text>
        ))}
      </Box>
      <Box marginTop={1}>
        <Text color={theme.colors.mutedForeground}>
          {"> "}
          {input}
        </Text>
        {loading && (
          <Text color={theme.colors.mutedForeground} dimColor>
            {" "}
            (scrivendo...)
          </Text>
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

function PomodoroPanel() {
  const theme = useTheme();
  const [fase, setFase] = useState<"focus" | "pausa">("focus");
  const durataFocus = 25 * 60;
  const durataPausa = 5 * 60;
  const durata = fase === "focus" ? durataFocus : durataPausa;

  return (
    <Box borderStyle="round" borderColor={theme.colors.border} paddingX={1}>
      <Timer
        duration={durata}
        format="ms"
        label={fase === "focus" ? "Zen Pomodoro - Focus" : "Zen Pomodoro - Pausa"}
        autoStart={fase === "focus"}
        color={fase === "focus" ? theme.colors.primary : theme.colors.success}
        onComplete={() => setFase((f) => (f === "focus" ? "pausa" : "focus"))}
      />
    </Box>
  );
}

function ClockHeader() {
  const theme = useTheme();
  const now = useClock();
  const ora = now.toLocaleTimeString("it-IT");
  const data = now.toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const oraGiorno = now.getHours();
  const saluto =
    oraGiorno < 12
      ? "Buongiorno"
      : oraGiorno < 18
        ? "Buon pomeriggio"
        : "Buonasera";
  return (
    <Box justifyContent="center">
      <Text color={theme.colors.accent} bold>
        {saluto}
      </Text>
      <Text color={theme.colors.foreground}> - {data} - </Text>
      <Text color={theme.colors.primary} bold>
        {ora}
      </Text>
    </Box>
  );
}

function App() {
  const theme = useTheme();
  return (
    <Box flexDirection="column" padding={1} gap={1}>
      <ClockHeader />
      <Box flexDirection="row" gap={1}>
        <CompanionPanel />
        <StatistichePanel />
      </Box>
      <PomodoroPanel />
    </Box>
  );
}

render(
  <ThemeProvider theme={draculaTheme}>
    <App />
  </ThemeProvider>
);
