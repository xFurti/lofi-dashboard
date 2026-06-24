#!/usr/bin/env node

import { execSync, spawn } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, "..");
const entry = resolve(projectRoot, "src/index.tsx");

// Check that the entry file exists
if (!existsSync(entry)) {
  console.error("Error: Cannot find src/index.tsx. Are you in the lofi-dashboard directory?");
  process.exit(1);
}

// Check that tsx is available
try {
  execSync("tsx --version", { stdio: "ignore" });
} catch {
  console.error("Error: tsx is not installed. Run 'npm install' first.");
  process.exit(1);
}

// Enable VT100 mode on Windows for proper ANSI escape code support
if (process.platform === "win32") {
  try {
    // Use PowerShell to enable virtual terminal processing in the current console
    execSync(
      'powershell -Command "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8"',
      { stdio: "ignore" }
    );
  } catch {
    // Continue anyway
  }
}

// Spawn tsx with inherited stdio so the terminal UI works correctly
// Do NOT use shell:true on Windows - it breaks ANSI escape code support
const child = spawn("tsx", [entry], {
  stdio: "inherit",
  cwd: projectRoot,
  env: {
    ...process.env,
    FORCE_COLOR: "1",
  },
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
