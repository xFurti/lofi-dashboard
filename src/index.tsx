import "dotenv/config";
import React, { useState, useCallback, useRef } from "react";
import { render, Box, Text } from "ink";
import { ThemeProvider, useTheme } from "@/components/ui/theme-provider";
import { draculaTheme } from "@/lib/terminal-themes/dracula";
import { Spinner } from "@/components/ui/spinner";
import { BarChart } from "@/components/ui/bar-chart";
import { ProgressBar } from "@/components/ui/progress-bar";
import { MascotSprite } from "@/components/ui/mascot-sprite";
import { useInput } from "@/hooks/use-input";
import { useAnimation } from "@/hooks/use-animation";
import { useChat, type ChatMessage } from "@/lib/useChat";
import { useGitStats } from "@/lib/useGitStats";
import { useClock } from "@/lib/useClock";
import { usePomodoro } from "@/lib/usePomodoro";
import { useSpotify, spotifyNext, spotifyPrevious, spotifyTogglePlay } from "@/lib/useSpotify";
import { useTypewriter } from "@/hooks/use-typewriter";

if (!process.env.GEMINI_API_KEY) {
  console.error(
    "Error: GEMINI_API_KEY not found. Copy .env.example to .env and add your key."
  );
  process.exit(1);
}

const AI_NAME = process.env.AI_NAME ?? "AI Desk Companion";
const SPOTIFY_ENABLED = process.env.SPOTIFY_ENABLED === "true";

type PanelId = "companion" | "spotify" | null;

// ─── Companion Panel ────────────────────────────────────────────────────────

function CompanionPanel({
  input,
  messages,
  loading,
  isFocused,
  notification,
}: {
  input: string;
  messages: ChatMessage[];
  loading: boolean;
  isFocused: boolean;
  notification: string | null;
}) {
  const theme = useTheme();

  const visible = messages.slice(-3);
  const mascotId = process.env.MASCOT ?? "cat";
  const mascotTheme = process.env.MASCOT_THEME ?? "dracula";

  const lastMsg = messages[messages.length - 1];
  const lastAiText = lastMsg?.role === "model" ? lastMsg.text : "";
  const { displayed: typedText, typing: typeRunning } = useTypewriter(lastAiText, 50);
  const mascotState: "idle" | "talking" | "thinking" =
    typeRunning ? "talking" : loading ? "thinking" : "idle";

  const pulseFrame = useAnimation({ intervalMs: 600 });
  const borderColor = isFocused
    ? pulseFrame % 2 === 0
      ? theme.colors.primary
      : theme.colors.accent
    : theme.colors.border;

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={borderColor}
      paddingX={1}
      width="50%"
    >
      <Box flexDirection="row" gap={1}>
        <Box flexDirection="column" width={10} flexShrink={0}>
          <MascotSprite
            mascotId={mascotId}
            themeId={mascotTheme}
            state={mascotState}
          />
        </Box>
        <Box flexDirection="column" flexGrow={1}>
          <Text color={theme.colors.accent} bold>
            {AI_NAME}
          </Text>
          <Box flexDirection="column" marginTop={1} gap={0}>
            {visible.length === 0 && loading && (
              <Spinner type="dots2" label="AI is thinking..." color={theme.colors.foreground} />
            )}
            {visible.map((m, i) => {
              const isLast = i === visible.length - 1;
              const isAi = m.role === "model";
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
              {isFocused && <Text color={theme.colors.accent}>|</Text>}
            </Text>
            {loading && (
              <Text color={theme.colors.mutedForeground} dimColor>
                {" "}
                (typing...)
              </Text>
            )}
          </Box>
          {notification && (
            <Text color={theme.colors.warning} dimColor>
              {" "}{notification}
            </Text>
          )}
        </Box>
      </Box>
    </Box>
  );
}

// ─── Stats Panel ────────────────────────────────────────────────────────────

function StatsPanel() {
  const theme = useTheme();
  const { stats, loading } = useGitStats();
  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor={theme.colors.border}
      paddingX={1}
      width="50%"
    >
      <Text color={theme.colors.accent} bold>
        Statistics
      </Text>
      {loading || !stats ? (
        <Box marginTop={1}>
          <Spinner type="clock" label="Loading statistics..." color={theme.colors.foreground} />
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

// ─── Pomodoro Panel ─────────────────────────────────────────────────────────

function PomodoroPanel({
  phase,
  remaining,
  running,
  completed,
  duration,
}: {
  phase: "focus" | "break";
  remaining: number;
  running: boolean;
  completed: boolean;
  duration: number;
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

// ─── Spotify Panel ──────────────────────────────────────────────────────────

function SpotifyPanel({
  track,
  error,
  isFocused,
}: {
  track: import("@/lib/useSpotify").SpotifyTrack | null;
  error: string | null;
  isFocused: boolean;
}) {
  const theme = useTheme();
  const borderColor = isFocused ? theme.colors.accent : theme.colors.border;

  if (error) {
    return (
      <Box borderStyle="round" borderColor={theme.colors.error} paddingX={1}>
        <Text color={theme.colors.error}>Spotify: {error}</Text>
      </Box>
    );
  }

  if (!track) {
    return (
      <Box borderStyle="round" borderColor={borderColor} paddingX={1}>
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
      borderColor={borderColor}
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
      {isFocused && (
        <Text color={theme.colors.accent}>
          [B] prev · [N] next · [M] {track.playing ? "pause" : "play"} · [Esc] unfocus
        </Text>
      )}
    </Box>
  );
}

// ─── Clock Header ───────────────────────────────────────────────────────────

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

// ─── Help Bar ───────────────────────────────────────────────────────────────

function HelpBar({ focused }: { focused: PanelId }) {
  const theme = useTheme();
  return (
    <Box justifyContent="center">
      <Text color={theme.colors.mutedForeground} dimColor>
        {focused === "companion"
          ? "[Enter] send message · [Esc] exit chat"
          : focused === "spotify"
            ? "[B] previous track · [N] next track · [M] play/pause · [Esc] exit"
            : "[Tab] switch panel · [Space] pomodoro start/pause · [R] pomodoro reset" +
              (SPOTIFY_ENABLED ? " · [B] prev track · [N] next track · [M] play/pause" : "")}
      </Text>
    </Box>
  );
}

// ─── App ────────────────────────────────────────────────────────────────────

function App() {
  const [chatInput, setChatInput] = useState("");
  const [focusedPanel, setFocusedPanel] = useState<PanelId>(null);

  const { messages, loading, send, notification } = useChat();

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

  const spotifyPlayingRef = useRef(false);
  if (spotify.track) {
    spotifyPlayingRef.current = spotify.track.playing;
  }

  const safeSpotify = (fn: () => Promise<void>) => {
    fn().catch(() => {});
  };

  useInput((input, key) => {
    // Tab — cycle focus: null → companion → spotify → null
    if (key.tab) {
      setFocusedPanel((prev) => {
        if (prev === null) return "companion";
        if (prev === "companion") return SPOTIFY_ENABLED ? "spotify" : null;
        return null;
      });
      return;
    }

    // ── Companion focused — chat input ───────────────────────────────────
    if (focusedPanel === "companion") {
      if (key.return) {
        if (chatInput.trim()) {
          send(chatInput);
          setChatInput("");
        }
        return;
      }
      if (key.backspace || key.delete) {
        setChatInput((prev) => prev.slice(0, -1));
        return;
      }
      if (key.escape) {
        setChatInput("");
        setFocusedPanel(null);
        return;
      }
      if (
        input &&
        !key.ctrl &&
        !key.meta &&
        !key.upArrow &&
        !key.downArrow &&
        !key.leftArrow &&
        !key.rightArrow
      ) {
        setChatInput((prev) => prev + input);
        return;
      }
      return;
    }

    // ── Spotify focused — playback controls ──────────────────────────────
    if (focusedPanel === "spotify") {
      if (key.escape) {
        setFocusedPanel(null);
        return;
      }
      if (input === "n") {
        safeSpotify(async () => { await spotifyNext(); await new Promise(r => setTimeout(r, 500)); spotify.refetch(); });
        return;
      }
      if (input === "b") {
        safeSpotify(async () => { await spotifyPrevious(); await new Promise(r => setTimeout(r, 500)); spotify.refetch(); });
        return;
      }
      if (input === "m") {
        safeSpotify(async () => { await spotifyTogglePlay(spotifyPlayingRef.current); await new Promise(r => setTimeout(r, 500)); spotify.refetch(); });
        return;
      }
      return;
    }

    // ── No panel focused — global controls ───────────────────────────────
    if (input === " " || (input === "" && !key.return && !key.backspace && !key.delete && !key.escape && !key.ctrl && !key.meta)) {
      pomodoroToggle();
      return;
    }
    if (input === "r" && !key.ctrl && !key.meta) {
      pomodoroReset();
      return;
    }
    if (SPOTIFY_ENABLED) {
      if (input === "n") {
        safeSpotify(async () => { await spotifyNext(); await new Promise(r => setTimeout(r, 500)); spotify.refetch(); });
        return;
      }
      if (input === "b") {
        safeSpotify(async () => { await spotifyPrevious(); await new Promise(r => setTimeout(r, 500)); spotify.refetch(); });
        return;
      }
      if (input === "m") {
        safeSpotify(async () => { await spotifyTogglePlay(spotifyPlayingRef.current); await new Promise(r => setTimeout(r, 500)); spotify.refetch(); });
        return;
      }
    }
  });

  return (
    <Box flexDirection="column" flexGrow={1} paddingX={1}>
      <Box flexDirection="column" flexGrow={1} justifyContent="center">
        <ClockHeader />
        <Box flexDirection="row" gap={1}>
          <CompanionPanel
            input={chatInput}
            messages={messages}
            loading={loading}
            isFocused={focusedPanel === "companion"}
            notification={notification}
          />
          <StatsPanel />
        </Box>
        {SPOTIFY_ENABLED && (
          <SpotifyPanel
            track={spotify.track}
            error={spotify.error}
            isFocused={focusedPanel === "spotify"}
          />
        )}
        <PomodoroPanel
          phase={phase}
          remaining={remaining}
          running={running}
          completed={completed}
          duration={duration}
        />
        <HelpBar focused={focusedPanel} />
      </Box>
    </Box>
  );
}

render(
  <ThemeProvider theme={draculaTheme}>
    <App />
  </ThemeProvider>,
  {
    patchConsole: true,
    exitOnCtrlC: false,
    alternateScreen: true,
  }
);
