import "dotenv/config";
import React, { useState, useCallback, useRef, useImperativeHandle, forwardRef } from "react";
import { render, Box, Text } from "ink";
import { ThemeProvider, useTheme } from "@/components/ui/theme-provider";
import { draculaTheme } from "@/lib/terminal-themes/dracula";
import { Spinner } from "@/components/ui/spinner";
import { BarChart } from "@/components/ui/bar-chart";
import { useInput } from "@/hooks/use-input";
import { useChat } from "@/lib/useChat";
import { useGitStats } from "@/lib/useGitStats";
import { useClock } from "@/lib/useClock";
import { usePomodoro } from "@/lib/usePomodoro";

// Validazione API key all'avvio
if (!process.env.GEMINI_API_KEY) {
  console.error(
    "Errore: GEMINI_API_KEY non trovata. Copia .env.example in .env e inserisci la tua chiave."
  );
  process.exit(1);
}

// Interfaccia esposta via ref da CompanionPanel
interface CompanionActions {
  submit: () => void;
  append: (ch: string) => void;
  backspace: () => void;
  clear: () => void;
}

const CompanionPanel = forwardRef<
  CompanionActions,
  {
    input: string;
    onInput: React.Dispatch<React.SetStateAction<string>>;
  }
>(function CompanionPanel({ input, onInput }, ref) {
  const theme = useTheme();
  const { messages, loading, send } = useChat();

  const submit = useCallback(() => {
    if (input.trim()) {
      send(input);
      onInput("");
    }
  }, [input, send, onInput]);

  const append = useCallback((ch: string) => {
    onInput((prev) => prev + ch);
  }, [onInput]);

  const backspace = useCallback(() => {
    onInput((prev) => prev.slice(0, -1));
  }, [onInput]);

  const clear = useCallback(() => {
    onInput("");
  }, [onInput]);

  // Espone le azioni al componente padre tramite ref
  useImperativeHandle(ref, () => ({ submit, append, backspace, clear }), [
    submit,
    append,
    backspace,
    clear,
  ]);

  const visibili = messages.slice(-3);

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
            wrap="wrap"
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
});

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
      ) : stats.error ? (
        <Box marginTop={1} flexDirection="column" gap={1}>
          <Text color={theme.colors.error} wrap="wrap">
            {stats.error}
          </Text>
          <Text color={theme.colors.mutedForeground} dimColor>
            Imposta STATS_PATH nel file .env
          </Text>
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

function PomodoroPanel({
  fase,
  remaining,
  running,
  completed,
  onToggle,
  onReset,
}: {
  fase: "focus" | "pausa";
  remaining: number;
  running: boolean;
  completed: boolean;
  onToggle: () => void;
  onReset: () => void;
}) {
  const theme = useTheme();

  const padNum = (n: number) => String(n).padStart(2, "0");
  const m = Math.floor((remaining % 3600) / 60);
  const s = remaining % 60;
  const tempo = `${padNum(m)}:${padNum(s)}`;

  const statusLabel = completed
    ? "Fatto!"
    : running
      ? "In corso"
      : "In pausa";

  const statusColor = completed
    ? theme.colors.success
    : running
      ? theme.colors.primary
      : theme.colors.mutedForeground;

  const labelColor = fase === "focus" ? theme.colors.primary : theme.colors.success;

  return (
    <Box
      borderStyle="round"
      borderColor={theme.colors.border}
      paddingX={1}
      gap={1}
    >
      <Text color={labelColor} bold>
        {fase === "focus" ? "Zen Pomodoro - Focus" : "Zen Pomodoro - Pausa"}
      </Text>
      <Text color={theme.colors.primary} bold>
        {tempo}
      </Text>
      <Text color={statusColor}>[{statusLabel}]</Text>
      <Text color={theme.colors.mutedForeground} dimColor>
        {completed
          ? "(premi R per resettare)"
          : "(premi Spazio per pausa/avvio · R per resettare)"}
      </Text>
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
    <Box flexShrink={0} justifyContent="center">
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
  const [chatInput, setChatInput] = useState("");
  const companionRef = useRef<CompanionActions>(null);

  const {
    fase,
    remaining,
    running,
    completed,
    toggleRunning: pomodoroToggle,
    reset: pomodoroReset,
  } = usePomodoro();

  const pomodoroRef = useRef<{
    toggle: () => void;
    reset: () => void;
  }>({ toggle: () => {}, reset: () => {} });

  pomodoroRef.current = {
    toggle: pomodoroToggle,
    reset: pomodoroReset,
  };

  // Unico handler per tutta l'app — nessun conflitto
  useInput((input, key) => {
    // Pomodoro: Spazio o R
    if (input === " " || (input === "" && !key.return && !key.backspace && !key.delete && !key.escape && !key.ctrl && !key.meta)) {
      pomodoroRef.current.toggle();
      return;
    }
    if (input === "r" && !key.ctrl && !key.meta) {
      pomodoroRef.current.reset();
      return;
    }

    // Chat: Enter
    if (key.return) {
      companionRef.current?.submit();
      return;
    }

    // Backspace
    if (key.backspace || key.delete) {
      companionRef.current?.backspace();
      return;
    }

    // Escape — pulisci input
    if (key.escape) {
      companionRef.current?.clear();
      return;
    }

    // Caratteri normali — ignora frecce, tab, ecc
    if (
      input &&
      !key.ctrl &&
      !key.meta &&
      !key.upArrow &&
      !key.downArrow &&
      !key.leftArrow &&
      !key.rightArrow &&
      !key.tab
    ) {
      companionRef.current?.append(input);
      return;
    }
  });

  return (
    <Box flexDirection="column" padding={1}>
      <ClockHeader />
      <Box flexDirection="row" gap={1}>
        <CompanionPanel ref={companionRef} input={chatInput} onInput={setChatInput} />
        <StatistichePanel />
      </Box>
      <PomodoroPanel
        fase={fase}
        remaining={remaining}
        running={running}
        completed={completed}
        onToggle={pomodoroToggle}
        onReset={pomodoroReset}
      />
    </Box>
  );
}

render(
  <ThemeProvider theme={draculaTheme}>
    <App />
  </ThemeProvider>
);
