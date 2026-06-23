import { useState, useEffect } from "react";
import { execSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

export interface GitStats {
  commitPerGiorno: { label: string; value: number }[];
  totalCommit: number;
  totalFile: number;
  lingue: { label: string; value: number }[];
  ultimiCommit: string[];
}

const GIORNI = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];

function contaCommitPerGiorno(cwd: string): { label: string; value: number }[] {
  try {
    const out = execSync(
      'git log --since="7 days ago" --pretty=format:"%ad" --date=format:"%w"',
      { encoding: "utf8", timeout: 5000, cwd }
    );
    const conteggio = [0, 0, 0, 0, 0, 0, 0];
    for (const riga of out.split("\n")) {
      const g = Number.parseInt(riga.trim(), 10);
      if (!Number.isNaN(g)) conteggio[g] += 1;
    }
    // ordina da ieri a 6 giorni fa
    const oggi = new Date().getDay();
    const risultato: { label: string; value: number }[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const g = (oggi - i + 7) % 7;
      risultato.push({ label: GIORNI[g], value: conteggio[g] });
    }
    return risultato;
  } catch {
    return GIORNI.map((g) => ({ label: g, value: 0 }));
  }
}

function contaTotalCommit(cwd: string): number {
  try {
    const out = execSync("git rev-list --count HEAD", {
      encoding: "utf8",
      timeout: 5000,
      cwd,
    });
    return Number.parseInt(out.trim(), 10) || 0;
  } catch {
    return 0;
  }
}

function raccogliFile(dir: string, base: string): string[] {
  const files: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return files;
  }
  for (const entry of entries) {
    if (entry === "node_modules" || entry === ".git" || entry === "dist") continue;
    const full = join(dir, entry);
    let s;
    try {
      s = statSync(full);
    } catch {
      continue;
    }
    if (s.isDirectory()) {
      files.push(...raccogliFile(full, base));
    } else {
      files.push(full);
    }
  }
  return files;
}

function contaLingue(files: string[]): { label: string; value: number }[] {
  const mappa: Record<string, number> = {};
  for (const f of files) {
    const ext = extname(f).toLowerCase();
    const lingua =
      ext === ".ts" || ext === ".tsx"
        ? "TypeScript"
        : ext === ".js" || ext === ".jsx"
          ? "JavaScript"
          : ext === ".json"
            ? "JSON"
            : ext === ".md"
              ? "Markdown"
              : ext === ".css"
                ? "CSS"
                : ext === ".html"
                  ? "HTML"
                  : "Altro";
    mappa[lingua] = (mappa[lingua] ?? 0) + 1;
  }
  return Object.entries(mappa)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
}

function ultimiCommit(cwd: string): string[] {
  try {
    const out = execSync('git log -5 --pretty=format:"%h %s"', {
      encoding: "utf8",
      timeout: 5000,
      cwd,
    });
    return out.split("\n").filter(Boolean);
  } catch {
    return [];
  }
}

function raccogliStats(): GitStats {
  const basePath = process.env.STATS_PATH || ".";
  const files = raccogliFile(basePath, basePath);
  return {
    commitPerGiorno: contaCommitPerGiorno(basePath),
    totalCommit: contaTotalCommit(basePath),
    totalFile: files.length,
    lingue: contaLingue(files),
    ultimiCommit: ultimiCommit(basePath),
  };
}

export function useGitStats(intervalMs = 60_000) {
  const [stats, setStats] = useState<GitStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const aggiorna = () => {
      setStats(raccogliStats());
      setLoading(false);
    };
    aggiorna();
    const id = setInterval(aggiorna, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return { stats, loading };
}
