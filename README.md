# lofi-dashboard

![lofi-dashboard Banner](graphics/hero-banner.png)

A terminal dashboard for developers. Featuring a live clock, an AI desk companion with animated mascots, Git statistics, a Pomodoro timer, and optional Spotify now-playing integration — all within your terminal.

Built with [Ink](https://github.com/vadimdemedes/ink) (React for the terminal) and powered by Google Gemini.

## ✨ Features

- **AI Desk Companion**: Powered by Gemini 2.5 Flash, offering spontaneous messages and responsive interactions. Fully customizable personality via `AI_PERSONA`.
- **Animated Mascots**: Choose from `cat`, `robot`, `ghost`, or `duck`. Each mascot has three animation states: idle, thinking (when AI is loading), and talking (when AI is responding). Responses appear with a typewriter effect.
- **Git Statistics**: Comprehensive overview including commits per day (last 7 days), total commits, file count, language breakdown, and recent commit messages. Supports single repositories or folders containing multiple repos.
- **Pomodoro Timer**: A classic 25-minute focus / 5-minute break cycle with a progress bar. Pause/resume with `Space` and reset with `R`.
- **Spotify Now-Playing**: An optional panel displaying the current track, artist, and playback progress with playback controls (previous, next, play/pause).
- **Theming**: Integrated Dracula theme, with independent color themes for mascots (`dracula`, `nord`, `gruvbox`, `monochrome`).
- **Locale-aware Clock**: Date and time formatted according to your configured locale.
- **Friendly Error Notifications**: When the AI is unavailable (rate limited or high demand), a subtle notification appears and auto-clears after 5 seconds.
- **Context-Sensitive Help Bar**: The bottom of the dashboard shows the available controls for the current focus state.

## 🎨 Customization

lofi-dashboard offers extensive customization to fit your personal style and workflow. All settings are managed through the `.env` file.

### Mascots & Themes

Express yourself with a variety of animated mascots, each available in multiple color themes:

| ID         | Description                                                                 | Themes                                                              |
| :--------- | :-------------------------------------------------------------------------- | :------------------------------------------------------------------ |
| `cat`      | A charming lo-fi cat that blinks and flicks its tail when idle, looks around when thinking, and perks up when talking. | `dracula`, `nord`, `gruvbox`, `monochrome`                          |
| `robot`    | A small terminal robot with LED eyes that scans when thinking and spins its antenna when talking.       | `dracula`, `nord`, `gruvbox`, `monochrome`                          |
| `ghost`    | A friendly floating ghost that bobs when idle, floats sideways when thinking, and wobbles when talking. | `dracula`, `nord`, `gruvbox`, `monochrome`                          |
| `duck`     | The classic rubber duck debugging companion that tilts its head when thinking and nods when talking.          | `dracula`, `nord`, `gruvbox`, `monochrome`                          |

## ⚡ Quick Start

### Windows

```bat
git clone https://github.com/yourusername/lofi-dashboard
cd lofi-dashboard
scripts\setup.bat
scripts\start.bat
```

### Unix/macOS

```bash
git clone https://github.com/yourusername/lofi-dashboard
cd lofi-dashboard
chmod +x scripts/*.sh
./scripts/setup.sh
./scripts/start.sh
```

The setup script will install dependencies and guide you through configuring your `.env` file.

## 🚀 Installation

To get started with lofi-dashboard, follow these simple steps:

```bash
git clone https://github.com/yourusername/lofi-dashboard
cd lofi-dashboard
npm install
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY
npm run dev
```

## ⚙️ Configuration

All configuration is handled via the `.env` file. Copy `.env.example` to begin customizing your dashboard.

### Required

| Variable         | Description                 |
| :--------------- | :-------------------------- |
| `GEMINI_API_KEY` | Your Google Gemini API key. |

### General

| Variable | Default   | Description                                                              |
| :------- | :-------- | :----------------------------------------------------------------------- |
| `LOCALE` | `en-US`   | BCP 47 locale tag for clock formatting (e.g., `it-IT`, `de-DE`, `ja-JP`). |

### Git Statistics

| Variable   | Default       | Description                                                 |
| :--------- | :------------ | :---------------------------------------------------------- |
| `STATS_PATH` | `.` (current dir) | Path to a Git repository, or a folder containing multiple repos. |

### AI Companion

| Variable   | Default           | Description                                                                                             |
| :--------- | :---------------- | :------------------------------------------------------------------------------------------------------ |
| `AI_NAME`  | `AI Desk Companion` | Display name for the companion panel.                                                                   |
| `AI_PERSONA` | _(none)_          | Custom personality injected into the system prompt. E.g., `"You are Byte, a sarcastic robot who hates Mondays."` |

### Mascot

| Variable     | Default   | Options                          | Description                  |
| :----------- | :-------- | :------------------------------- | :--------------------------- |
| `MASCOT`     | `cat`     | `cat`, `robot`, `ghost`, `duck`  | Which mascot to display.     |
| `MASCOT_THEME` | `dracula` | `dracula`, `nord`, `gruvbox`, `monochrome` | Color theme for the mascot. |

### Spotify (optional)

| Variable            | Default      | Description                                                                 |
| :------------------ | :----------- | :-------------------------------------------------------------------------- |
| `SPOTIFY_ENABLED`   | `false`      | Set to `true` to show the now-playing panel with playback controls.         |
| `SPOTIFY_CLIENT_ID` | _(none)_     | Your Spotify app client ID.                                                 |
| `SPOTIFY_CLIENT_SECRET` | _(none)_     | Your Spotify app client secret.                                             |
| `SPOTIFY_REFRESH_TOKEN` | _(none)_     | OAuth refresh token (see setup below).                                      |
| `SPOTIFY_REDIRECT_URI` | `http://127.0.0.1:3000/callback` | Must match your Spotify app's registered redirect URI exactly.              |

## 🎵 Spotify Setup

### Using the setup script (recommended)

```bat
scripts\spotify-setup.bat
```
```bash
./scripts/spotify-setup.sh
```

The script will check your configuration, open your browser for Spotify login, and print your refresh token.

### Manual setup

1.  Go to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and create an app.
2.  Set the redirect URI to `http://127.0.0.1:3000/callback`.
3.  Copy your Client ID and Client Secret into your `.env` file.
4.  Run the authentication helper:

    ```bash
    node scripts/spotify-auth.mjs
    ```

    This will open your browser for Spotify login, handle the OAuth callback, and print your refresh token. Paste this token into your `.env` file as `SPOTIFY_REFRESH_TOKEN`.
5.  Set `SPOTIFY_ENABLED=true` in your `.env` file and restart the dashboard.

## ⌨️ Keybindings

| Key       | Action                                    |
| :-------- | :---------------------------------------- |
| `Tab`     | Switch focus between panels (Chat → Spotify → None) |
| `Space`   | Pomodoro pause/resume (when no panel focused)   |
| `R`       | Pomodoro reset (when no panel focused)          |
| `B`       | Spotify: previous track (Spotify focus or no focus) |
| `N`       | Spotify: next track (Spotify focus or no focus)     |
| `M`       | Spotify: play/pause (Spotify focus or no focus)     |
| `Enter`   | Send chat message (when chat focused)            |
| `Backspace` | Delete last character (when chat focused)      |
| `Escape`  | Clear chat input and unfocus                     |
| `Ctrl+C`  | Quit                                             |

### Focus System

The dashboard uses a Tab-based focus system to avoid key conflicts between chat, Spotify, and Pomodoro controls:

- **No panel focused** (default): `Space`/`R` control Pomodoro, `B`/`N`/`M` control Spotify
- **Chat focused** (Tab once): all keyboard input goes to the chat. Press `Escape` to unfocus.
- **Spotify focused** (Tab twice): `B`/`N`/`M` control Spotify playback. Press `Escape` to unfocus.

The help bar at the bottom always shows the available controls for the current focus state.

## 📜 Scripts

### Startup Scripts

| Script | Description |
| :--- | :--- |
| `scripts\setup.bat` / `./scripts/setup.sh` | First-time setup: install deps, configure `.env` |
| `scripts\start.bat` / `./scripts/start.sh` | Start the dashboard (auto-installs deps if missing) |
| `scripts\spotify-setup.bat` / `./scripts/spotify-setup.sh` | One-time Spotify OAuth setup |

### npm Scripts

| Command | Description |
| :--- | :--- |
| `npm run lofi` | Start the dashboard |
| `npm run dev` | Start the dashboard (alias) |
| `npm run start` | Start the dashboard (alias) |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run spotify-setup` | One-time Spotify OAuth setup |
| `npm link` | Install globally, then run `lofi` from anywhere |

## 📁 Project Structure

```
bin/
  lofi.mjs                      — Global CLI entry point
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
  setup.bat                     — Windows first-time setup
  setup.sh                      — Unix/macOS first-time setup
  start.bat                     — Windows daily launcher
  start.sh                      — Unix/macOS daily launcher
  spotify-setup.bat             — Windows Spotify OAuth setup
  spotify-setup.sh              — Unix/macOS Spotify OAuth setup
  spotify-auth.mjs              — Spotify OAuth helper (called by setup scripts)
```

## 📄 License

MIT
