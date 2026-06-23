#!/usr/bin/env node
/**
 * Spotify OAuth helper — run once to get a refresh token.
 *
 * Usage:
 *   node scripts/spotify-auth.mjs
 *
 * Prerequisites:
 *   1. Create a Spotify app at https://developer.spotify.com/dashboard
  *   2. Add http://127.0.0.1:3000/callback as a Redirect URI in your app settings
 *   3. Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in your .env
 *      (or pass them as env vars: SPOTIFY_CLIENT_ID=xxx SPOTIFY_CLIENT_SECRET=yyy node scripts/spotify-auth.mjs)
 *
 * The script will:
 *   1. Print an authorization URL — open it in your browser
 *   2. Start a temporary server on 127.0.0.1:3000
 *   3. Exchange the auth code for tokens
 *   4. Print your SPOTIFY_REFRESH_TOKEN to paste into .env
 */

import { createServer } from "node:http";
import { exec } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// Load .env manually (dotenv may not be available as a direct dep in scripts)
const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, "../.env");
if (existsSync(envPath)) {
  const lines = readFileSync(envPath, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

const CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
const REDIRECT_URI = process.env.SPOTIFY_REDIRECT_URI || "http://127.0.0.1:3000/callback";
const SCOPES = "user-read-currently-playing user-read-playback-state user-modify-playback-state";

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error(
    "\nError: SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET must be set in .env\n" +
    "Get them at https://developer.spotify.com/dashboard\n"
  );
  process.exit(1);
}

const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: "code",
    redirect_uri: REDIRECT_URI,
    scope: SCOPES,
  });

const authUrl = "https://accounts.spotify.com/authorize?" + params.toString();

console.log("\n--- Spotify Auth Setup ---\n");
console.log("Redirect URI (must match your Spotify app settings exactly):");
console.log("   " + REDIRECT_URI);
console.log("   Length: " + REDIRECT_URI.length + " chars");
console.log("   Hex: " + Buffer.from(REDIRECT_URI).toString("hex") + "\n");
console.log("Redirect URI from params (decoded):");
console.log("   " + params.get("redirect_uri") + "\n");
console.log("1. Open this URL in your browser:\n");
console.log("   " + authUrl + "\n");
console.log("2. Authorize the app — you will be redirected to 127.0.0.1:3000");
console.log("3. Waiting for callback...\n");

// Try to open the browser automatically
if (process.platform === "win32") {
  // PowerShell handles URLs with & correctly, unlike cmd.exe
  exec(`powershell -NoProfile -Command "Start-Process '${authUrl}'"`);
} else if (process.platform === "darwin") {
  exec(`open "${authUrl}"`);
} else {
  exec(`xdg-open "${authUrl}"`);
}

const server = createServer(async (req, res) => {
  if (!req.url?.startsWith("/callback")) {
    res.writeHead(404);
    res.end();
    return;
  }

  const url = new URL(req.url, "http://127.0.0.1:3000");
  const code = url.searchParams.get("code");
  const error = url.searchParams.get("error");

  if (error || !code) {
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end("<h2>Authorization failed: " + (error ?? "no code") + "</h2><p>Close this tab.</p>");
    console.error("Authorization failed:", error ?? "no code received");
    server.close();
    return;
  }

  // Exchange code for tokens
  const credentials = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString("base64");
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: REDIRECT_URI,
  });

  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!tokenRes.ok) {
    const text = await tokenRes.text();
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end("<h2>Token exchange failed</h2><pre>" + text + "</pre><p>Close this tab.</p>");
    console.error("Token exchange failed:", text);
    server.close();
    return;
  }

  const tokens = await tokenRes.json();

  res.writeHead(200, { "Content-Type": "text/html" });
  res.end(
    "<h2>Success!</h2><p>Your refresh token has been printed in the terminal. Close this tab.</p>"
  );

  console.log("\n--- Done! Add these to your .env ---\n");
  console.log(`SPOTIFY_ENABLED=true`);
  console.log(`SPOTIFY_REFRESH_TOKEN=${tokens.refresh_token}`);
  console.log("\n------------------------------------\n");

  server.close();
});

server.listen(3000, "127.0.0.1", () => {});

server.on("error", (err) => {
  console.error("Server error:", err.message);
  process.exit(1);
});
