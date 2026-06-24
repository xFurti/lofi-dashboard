import { useState, useEffect, useRef, useCallback } from "react";

export interface SpotifyTrack {
  title: string;
  artist: string;
  album: string;
  progress: number;   // milliseconds
  duration: number;   // milliseconds
  playing: boolean;
}

interface TokenCache {
  accessToken: string;
  expiresAt: number; // Date.now() ms
}

let tokenCache: TokenCache | null = null;

async function refreshAccessToken(): Promise<string> {
  if (tokenCache && Date.now() < tokenCache.expiresAt - 30_000) {
    return tokenCache.accessToken;
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error("Missing SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, or SPOTIFY_REFRESH_TOKEN");
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!res.ok) {
    throw new Error(`Spotify token refresh failed: ${res.status}`);
  }

  const data = await res.json() as { access_token: string; expires_in: number };
  tokenCache = {
    accessToken: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  return tokenCache.accessToken;
}

async function fetchCurrentlyPlaying(): Promise<SpotifyTrack | null> {
  let token = await refreshAccessToken();

  let res = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) {
    tokenCache = null;
    token = await refreshAccessToken();
    res = await fetch("https://api.spotify.com/v1/me/player/currently-playing", {
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  if (res.status === 204 || res.status === 202) return null;
  if (!res.ok) throw new Error(`Spotify API error: ${res.status}`);

  const data = await res.json() as any;

  if (!data?.item) return null;

  return {
    title: data.item.name ?? "Unknown",
    artist: (data.item.artists ?? []).map((a: any) => a.name).join(", ") || "Unknown",
    album: data.item.album?.name ?? "",
    progress: data.progress_ms ?? 0,
    duration: data.item.duration_ms ?? 1,
    playing: data.is_playing ?? false,
  };
}

async function apiCall(endpoint: string, method: string): Promise<void> {
  let token = await refreshAccessToken();
  let res = await fetch(`https://api.spotify.com/v1${endpoint}`, {
    method,
    headers: { Authorization: `Bearer ${token}` },
  });

  if (res.status === 401) {
    tokenCache = null;
    token = await refreshAccessToken();
    res = await fetch(`https://api.spotify.com/v1${endpoint}`, {
      method,
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // 204 = success (no content), 200 = ok, 404 = no active device, 403 = no device/premium
  if (res.status !== 204 && res.status !== 200 && res.status !== 404 && res.status !== 403) {
    throw new Error(`Spotify API error: ${res.status}`);
  }
}

export async function spotifyNext(): Promise<void> {
  await apiCall("/me/player/next", "POST");
}

export async function spotifyPrevious(): Promise<void> {
  await apiCall("/me/player/previous", "POST");
}

export async function spotifyTogglePlay(playing: boolean): Promise<void> {
  await apiCall(playing ? "/me/player/pause" : "/me/player/play", "PUT");
}

export function useSpotify(pollMs = 10_000) {
  const enabled = process.env.SPOTIFY_ENABLED === "true";
  const [track, setTrack] = useState<SpotifyTrack | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cancelledRef = useRef(false);
  const inFlightRef = useRef(false);

  const poll = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const result = await fetchCurrentlyPlaying();
      if (!cancelledRef.current) {
        setTrack(result);
        setError(null);
      }
    } catch (err: any) {
      if (!cancelledRef.current) {
        setError(err?.message ?? "Spotify error");
      }
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    cancelledRef.current = false;

    poll();
    const id = setInterval(poll, pollMs);
    return () => {
      cancelledRef.current = true;
      clearInterval(id);
    };
  }, [enabled, pollMs, poll]);

  return { track, error, enabled, refetch: poll };
}
