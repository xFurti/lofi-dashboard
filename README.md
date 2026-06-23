# lofi-dashboard

A terminal dashboard for developers. Live clock, AI desk companion with animated mascot, git statistics, Pomodoro timer, and optional Spotify now-playing — all inside your terminal.

Built with [Ink](https://github.com/vadimdemedes/ink) (React for the terminal) and Google Gemini.

---

## Features

- **AI Desk Companion** — Powered by Gemini 2.5 Flash. Sends spontaneous messages and responds to your input. Fully customizable personality via `AI_PERSONA`.
- **Animated mascot** — Choose from `cat`, `robot`, `ghost`, or `duck`. Animates while the AI is typing.
- **Git statistics** — Commits per day (last 7 days), total commits, file count, language breakdown, and recent commit messages. Supports a single repo or a folder containing multiple repos.
- **Pomodoro timer** — 25-min focus / 5-min break with a progress bar. Space to pause/resume, R to reset.
- **Spotify now-playing** — Optional panel showing current track, artist, and a progress bar. Enable via `.env`.
- **Theming** — Dracula theme built in. Mascot has its own independent color theme.
- **Locale-aware clock** — Date and time formatted to your locale.

---

## Requirements

- Node.js 18+
- A [Gemini API key](https://aistudio.google.com) (free tier available)
- Git (for statistics panel)
- A Spotify app (optional, for the now-playing panel)

---

## Installation

```bash
git clone https://github.com/yourusername/lofi-dashboard
cd lofi-dashboard
npm install
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY
npm run dev
```

---

## Configuration

All configuration is done via the `.env` file. Copy `.env.example` to get started.

### Required

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Your Google Gemini API key |

### General

| Variable | Default | Description |
|---|---|---|
| `LOCALE` | `en-US` | BCP 47 locale tag for clock formatting (e.g. `it-IT`, `de-DE`, `ja-JP`) |

### Git Statistics

| Variable | Default | Description |
|---|---|---|
| `STATS_PATH` | `.` (current dir) | Path to a git repo, or a folder containing multiple repos |

### AI Companion

| Variable | Default | Description |
|---|---|---|
| `AI_NAME` | `AI Desk Companion` | Display name for the companion panel |
| `AI_PERSONA` | _(none)_ | Custom personality injected into the system prompt. E.g. `"You are Byte, a sarcastic robot who hates Mondays."` |

### Mascot

| Variable | Default | Options | Description |
|---|---|---|---|
| `MASCOT` | `cat` | `cat`, `robot`, `ghost`, `duck` | Which mascot to display |
| `MASCOT_THEME` | `dracula` | `dracula`, `nord`, `gruvbox`, `monochrome` | Color theme for the mascot |

### Spotify (optional)

| Variable | Default | Description |
|---|---|---|
| `SPOTIFY_ENABLED` | `false` | Set to `true` to show the now-playing panel with playback controls |
| `SPOTIFY_CLIENT_ID` | _(none)_ | Your Spotify app client ID |
| `SPOTIFY_CLIENT_SECRET` | _(none)_ | Your Spotify app client secret |
| `SPOTIFY_REFRESH_TOKEN` | _(none)_ | OAuth refresh token (see setup below) |
| `SPOTIFY_REDIRECT_URI` | `http://127.0.0.1:3000/callback` | Must match your Spotify app's registered redirect URI exactly |

---

## Spotify Setup

1. Go to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and create an app.
2. Set the redirect URI to `http://localhost:3000/callback`.
3. Copy your Client ID and Client Secret into `.env`.
4. Run the auth helper:

```bash
node scripts/spotify-auth.mjs
```

This opens your browser for the Spotify login, handles the OAuth callback, and prints your refresh token. Paste it into `.env` as `SPOTIFY_REFRESH_TOKEN`.

5. Set `SPOTIFY_ENABLED=true` in `.env` and restart the dashboard.

---

## Keybindings

| Key | Action |
|---|---|
| `Space` | Pomodoro pause/resume (when not typing in chat) |
| `R` | Pomodoro reset (when not typing in chat) |
| `B` | Spotify: previous track (when not typing in chat) |
| `N` | Spotify: next track (when not typing in chat) |
| `M` | Spotify: play/pause (when not typing in chat) |
| `Enter` | Send chat message |
| `Backspace` | Delete last character in chat |
| `Escape` | Clear chat input |
| `Ctrl+C` | Quit |

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dashboard |
| `npm run start` | Start the dashboard |
| `npm run typecheck` | Run TypeScript type checking |
| `node scripts/spotify-auth.mjs` | One-time Spotify OAuth setup |

---

## Mascots

| ID | Description |
|---|---|
| `cat` | A lo-fi cat. Blinks and flicks its tail when idle, perks up when talking. |
| `robot` | A small terminal robot with LED eyes. Antenna spins when talking. |
| `ghost` | A floating ghost. Bobs gently when idle, wobbles when talking. |
| `duck` | The classic rubber duck debugging companion. Nods when talking. |

## Mascot Themes

| ID | Colors |
|---|---|
| `dracula` | Purple body, green eyes, pink accents |
| `nord` | Blue/cyan tones |
| `gruvbox` | Warm orange/yellow tones |
| `monochrome` | Terminal foreground color only |

---

## Project Structure

```
src/
  index.tsx                     — App entry point, all panels
  components/ui/
    bar-chart.tsx               — Horizontal/vertical bar chart
    line-chart.tsx              — ASCII line chart
    mascot-sprite.tsx           — Animated mascot component
    progress-bar.tsx            — Progress bar
    spinner.tsx                 — Animated spinner
    theme-provider.tsx          — Theme context
    timer.tsx                   — Standalone timer component
  hooks/
    use-animation.ts            — Pooled interval animation tick
    use-input.ts                — Ink useInput wrapper
    use-interval.ts             — Safe setInterval hook
    use-typewriter.ts           — Character-by-character text reveal
  lib/
    useChat.ts                  — Gemini chat hook
    useClock.ts                 — 1-second clock
    useGitStats.ts              — Git statistics (async, multi-repo)
    usePomodoro.ts              — Pomodoro state machine
    useSpotify.ts               — Spotify now-playing hook
    utils.ts                    — cn() utility
    mascots/                    — Mascot frame definitions
    terminal-themes/            — Color themes
scripts/
  spotify-auth.mjs              — One-time Spotify OAuth helper
```

---

## License

MIT
