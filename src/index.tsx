import "dotenv/config";
import React, { useState, useCallback, useRef, useImperativeHandle, forwardRef } from "react";
import { render, Box, Text } from "ink";
import { ThemeProvider, useTheme } from "@/components/ui/theme-provider";
import { draculaTheme } from "@/lib/terminal-themes/dracula";
import { Spinner } from "@/components/ui/spinner";
import { BarChart } from "@/components/ui/bar-chart";
import { ProgressBar } from "@/components/ui/progress-bar";
import { MascotSprite } from "@/components/ui/mascot-sprite";
import { useInput } from "@/hooks/use-input";
import { useAnimation } from "@/hooks/use-animation";
import { useChat } from "@/lib/useChat";
import { useGitStats } from "@/lib/useGitStats";
import { useClock } from "@/lib/useClock";
import { usePomodoro } from "@/lib/usePomodoro";
import { useSpotify, spotifyNext, spotifyPrevious, spotifyTogglePlay } from "@/lib/useSpotify";
import { useTypewriter } from "@/hooks/use-typewriter";

// Validate API key at startup
if (!process.env.GEMINI_API_KEY) {
  console.error(
    "Error: GEMINI_API_KEY not found. Copy .env.example to .env and add your key."
  );
  process.exit(1);
}

const AI_NAME = process.env.AI_NAME ?? "AI Desk Companion";
const SPOTIFY_ENABLED = process.env.SPOTIFY_ENABLED === "true";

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
    focused: boolean;
  }
>(function CompanionPanel({ input, onInput, focused }, ref) {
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

  // Typewriter effect for the last AI message
  const lastMsg = messages[messages.length - 1];
  const lastAiText = lastMsg?.role === "model" ? lastMsg.text : "";
  const { displayed: typedText, typing: typeRunning } = useTypewriter(lastAiText, 28);

  // Mascot talks while loading OR while typewriter is still running
  const mascotTalking = loading || typeRunning;

  // Border pulse when focused (user is typing)
  const pulseFrame = useAnimation({ intervalMs: 600 });
  const borderColor = focused
    ? pulseFrame % 2 === 0
      ? theme.colors.primary
      : theme.colors.accent
    : theme.colors.primary;

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={borderColor}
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
            state={mascotTalking ? "talking" : "idle"}
          />
        </Box>

        {/* Content column */}
        <Box flexDirection="column" flexGrow={1}>
          <Text color={theme.colors.accent} bold>
            {AI_NAME}
          </Text>
          <Box flexDirection="column" marginTop={1} gap={0}>
            {visible.length === 0 && loading && (
              <Spinner label="AI is thinking..." color={theme.colors.foreground} />
            )}
            {visible.map((m, i) => {
              const isLast = i === visible.length - 1;
              const isAi = m.role === "model";
              // Apply typewriter only to the last AI message
              const text = isLast && isAi ? typedText : m.text;
              return (
                <Text
                  key={i}
                  color={m.role === "user" ? theme.colors.info : theme.colors.foreground}
                  wrap="wrap"
                >
                  {m.role === "user" ? "> " : ""}
                  {text}
                </Text>
              );
            })}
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
  duration,
  onToggle,
  onReset,
}: {
  phase: "focus" | "break";
  remaining: number;
  running: boolean;
  completed: boolean;
  duration: number;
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
  const barColor = phase === "focus" ? theme.colors.primary : theme.colors.success;

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={theme.colors.border}
      paddingX={1}
      paddingY={0}
    >
      <Box gap={1}>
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
      <ProgressBar
        value={duration - remaining}
        total={duration}
        width={50}
        showPercent={false}
        color={barColor}
      />
    </Box>
  );
}

function SpotifyPanel({ track, error }: { track: import("@/lib/useSpotify").SpotifyTrack | null; error: string | null }) {
  const theme = useTheme();

  if (error) {
    return (
      <Box borderStyle="round" borderColor={theme.colors.error} paddingX={1}>
        <Text color={theme.colors.error}>Spotify: {error}</Text>
      </Box>
    );
  }

  if (!track) {
    return (
      <Box borderStyle="round" borderColor={theme.colors.border} paddingX={1}>
        <Text color={theme.colors.mutedForeground} dimColor>
          ♪ Nothing playing
        </Text>
      </Box>
    );
  }

  const progressSecs = Math.floor(track.progress / 1000);
  const durationSecs = Math.floor(track.duration / 1000);
  const fmt = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={theme.colors.border}
      paddingX={1}
    >
      <Box gap={1}>
        <Text color={theme.colors.success}>
          {track.playing ? "♪" : "⏸"}
        </Text>
        <Text color={theme.colors.foreground} bold>
          {track.title}
        </Text>
        <Text color={theme.colors.mutedForeground}>—</Text>
        <Text color={theme.colors.mutedForeground}>{track.artist}</Text>
        <Text color={theme.colors.mutedForeground} dimColor>
          {fmt(progressSecs)}/{fmt(durationSecs)}
        </Text>
      </Box>
      <ProgressBar
        value={track.progress}
        total={track.duration}
        width={50}
        showPercent={false}
        color={theme.colors.success}
      />
      <Text color={theme.colors.mutedForeground} dimColor>
        [B] previous · [N] next · [M] {track.playing ? "pause" : "play"}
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
  const [chatFocused, setChatFocused] = useState(false);
  const companionRef = useRef<CompanionActions>(null);

  const {
    phase,
    remaining,
    running,
    completed,
    duration,
    toggleRunning: pomodoroToggle,
    reset: pomodoroReset,
  } = usePomodoro();

  const spotify = useSpotify();

  const pomodoroRef = useRef<{
    toggle: () => void;
    reset: () => void;
  }>({ toggle: () => {}, reset: () => {} });

  pomodoroRef.current = {
    toggle: pomodoroToggle,
    reset: pomodoroReset,
  };

  // Track the last known playing state for toggle
  const spotifyPlayingRef = useRef(false);
  if (spotify.track) {
    spotifyPlayingRef.current = spotify.track.playing;
  }

  // Single input handler for the whole app — no conflicts
  useInput((input, key) => {
    // When chat is NOT focused: Pomodoro and Spotify controls
    if (!chatFocused) {
      // Pomodoro: Space or R
      if (input === " " || (input === "" && !key.return && !key.backspace && !key.delete && !key.escape && !key.ctrl && !key.meta)) {
        pomodoroRef.current.toggle();
        return;
      }
      if (input === "r" && !key.ctrl && !key.meta) {
        pomodoroRef.current.reset();
        return;
      }

      // Spotify: B = previous, N = next, M = play/pause
      if (SPOTIFY_ENABLED) {
        const safeSpotify = (fn: () => Promise<void>) => {
          fn().catch((err) => console.error("[Spotify]", err.message));
        };
        if (input === "n") {
          safeSpotify(spotifyNext);
          return;
        }
        if (input === "b") {
          safeSpotify(spotifyPrevious);
          return;
        }
        if (input === "m") {
          safeSpotify(() => spotifyTogglePlay(spotifyPlayingRef.current));
          return;
        }
      }
    }

    // Chat: Enter to send
    if (key.return) {
      companionRef.current?.submit();
      setChatFocused(false);
      return;
    }

    // Backspace to delete
    if (key.backspace || key.delete) {
      companionRef.current?.backspace();
      return;
    }

    // Escape — clear input and unfocus
    if (key.escape) {
      companionRef.current?.clear();
      setChatFocused(false);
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
      setChatFocused(true);
      return;
    }
  });

  return (
    <Box flexDirection="column" padding={1}>
      <ClockHeader />
      <Box flexDirection="row" gap={1}>
        <CompanionPanel
          ref={companionRef}
          input={chatInput}
          onInput={setChatInput}
          focused={chatFocused}
        />
        <StatsPanel />
      </Box>
      {SPOTIFY_ENABLED && <SpotifyPanel track={spotify.track} error={spotify.error} />}
      <PomodoroPanel
        phase={phase}
        remaining={remaining}
        running={running}
        completed={completed}
        duration={duration}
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
