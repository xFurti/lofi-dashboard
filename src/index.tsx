import "dotenv/config";
import React, { useState, useCallback, useRef, useImperativeHandle, forwardRef } from "react";
import { render, Box, Text } from "ink";
import { ThemeProvider, useTheme } from "@/components/ui/theme-provider";
import { draculaTheme } from "@/lib/terminal-themes/dracula";
import { Spinner } from "@/components/ui/spinner";
import { BarChart } from "@/components/ui/bar-chart";
import { MascotSprite } from "@/components/ui/mascot-sprite";
import { useInput } from "@/hooks/use-input";
import { useChat } from "@/lib/useChat";
import { useGitStats } from "@/lib/useGitStats";
import { useClock } from "@/lib/useClock";
import { usePomodoro } from "@/lib/usePomodoro";

// Validate API key at startup
if (!process.env.GEMINI_API_KEY) {
  console.error(
    "Error: GEMINI_API_KEY not found. Copy .env.example to .env and add your key."
  );
  process.exit(1);
}

// Actions exposed via ref from CompanionPanel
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

  // Expose actions to parent via ref
  useImperativeHandle(ref, () => ({ submit, append, backspace, clear }), [
    submit,
    append,
    backspace,
    clear,
  ]);

  const visible = messages.slice(-3);
  const mascotId = process.env.MASCOT ?? "cat";
  const mascotTheme = process.env.MASCOT_THEME ?? "dracula";

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={theme.colors.primary}
      paddingX={1}
      width="50%"
    >
      {/* Side-by-side: mascot left, content right */}
      <Box flexDirection="row" gap={1}>
        {/* Mascot column — fixed width */}
        <Box flexDirection="column" width={10} flexShrink={0}>
          <MascotSprite
            mascotId={mascotId}
            themeId={mascotTheme}
            state={loading ? "talking" : "idle"}
          />
        </Box>

        {/* Content column */}
        <Box flexDirection="column" flexGrow={1}>
          <Text color={theme.colors.accent} bold>
            AI Desk Companion
          </Text>
          <Box flexDirection="column" marginTop={1} gap={0}>
            {visible.length === 0 && loading && (
              <Spinner label="AI is thinking..." color={theme.colors.foreground} />
            )}
            {visible.map((m, i) => (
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
                (typing...)
              </Text>
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  );
});

function StatsPanel() {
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
        Statistics
      </Text>
      {loading || !stats ? (
        <Box marginTop={1}>
          <Spinner label="Loading statistics..." color={theme.colors.foreground} />
        </Box>
      ) : stats.error ? (
        <Box marginTop={1} flexDirection="column" gap={1}>
          <Text color={theme.colors.error} wrap="wrap">
            {stats.error}
          </Text>
          <Text color={theme.colors.mutedForeground} dimColor>
            Set STATS_PATH in your .env file
          </Text>
        </Box>
      ) : (
        <Box flexDirection="column" marginTop={1} gap={1}>
          <BarChart
            data={stats.commitsByDay}
            width={34}
            title="Commits (7d)"
          />
          <Text color={theme.colors.mutedForeground}>
            Total: {stats.totalCommit} commits · {stats.totalFile} files
          </Text>
          <Box flexDirection="column">
            <Text color={theme.colors.primary} bold>
              Languages
            </Text>
            {stats.languages.map((l) => (
              <Text key={l.label} color={theme.colors.foreground}>
                {l.label}: {l.value}
              </Text>
            ))}
          </Box>
          {stats.recentCommits.length > 0 && (
            <Box flexDirection="column">
              <Text color={theme.colors.primary} bold>
                Recent commits
              </Text>
              {stats.recentCommits.slice(0, 3).map((c, i) => (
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
  phase,
  remaining,
  running,
  completed,
  onToggle,
  onReset,
}: {
  phase: "focus" | "break";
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
  const time = `${padNum(m)}:${padNum(s)}`;

  const statusLabel = completed
    ? "Done!"
    : running
      ? "Running"
      : "Paused";

  const statusColor = completed
    ? theme.colors.success
    : running
      ? theme.colors.primary
      : theme.colors.mutedForeground;

  const labelColor = phase === "focus" ? theme.colors.primary : theme.colors.success;

  return (
    <Box
      borderStyle="round"
      borderColor={theme.colors.border}
      paddingX={1}
      gap={1}
    >
      <Text color={labelColor} bold>
        {phase === "focus" ? "Zen Pomodoro - Focus" : "Zen Pomodoro - Break"}
      </Text>
      <Text color={theme.colors.primary} bold>
        {time}
      </Text>
      <Text color={statusColor}>[{statusLabel}]</Text>
      <Text color={theme.colors.mutedForeground} dimColor>
        {completed
          ? "(press R to reset)"
          : "(press Space to pause/resume · R to reset)"}
      </Text>
    </Box>
  );
}

function ClockHeader() {
  const theme = useTheme();
  const now = useClock();
  const locale = process.env.LOCALE || "en-US";
  const time = now.toLocaleTimeString(locale);
  const date = now.toLocaleDateString(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const hour = now.getHours();
  const greeting =
    hour < 12
      ? "Good morning"
      : hour < 18
        ? "Good afternoon"
        : "Good evening";
  return (
    <Box flexShrink={0} justifyContent="center">
      <Text color={theme.colors.accent} bold>
        {greeting}
      </Text>
      <Text color={theme.colors.foreground}> - {date} - </Text>
      <Text color={theme.colors.primary} bold>
        {time}
      </Text>
    </Box>
  );
}

function App() {
  const [chatInput, setChatInput] = useState("");
  const companionRef = useRef<CompanionActions>(null);

  const {
    phase,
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

  // Single input handler for the whole app — no conflicts
  useInput((input, key) => {
    // Pomodoro: Space or R
    if (input === " " || (input === "" && !key.return && !key.backspace && !key.delete && !key.escape && !key.ctrl && !key.meta)) {
      pomodoroRef.current.toggle();
      return;
    }
    if (input === "r" && !key.ctrl && !key.meta) {
      pomodoroRef.current.reset();
      return;
    }

    // Chat: Enter to send
    if (key.return) {
      companionRef.current?.submit();
      return;
    }

    // Backspace to delete
    if (key.backspace || key.delete) {
      companionRef.current?.backspace();
      return;
    }

    // Escape — clear input
    if (key.escape) {
      companionRef.current?.clear();
      return;
    }

    // Regular characters — ignore arrows, tab, etc.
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
        <StatsPanel />
      </Box>
      <PomodoroPanel
        phase={phase}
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
