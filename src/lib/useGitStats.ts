import { useState, useEffect } from "react";
import { exec } from "node:child_process";
import { readdir, stat } from "node:fs/promises";
import { join, extname, basename } from "node:path";

export interface GitStats {
  commitPerGiorno: { label: string; value: number }[];
  totalCommit: number;
  totalFile: number;
  lingue: { label: string; value: number }[];
  ultimiCommit: string[];
  error?: string;
}

const GIORNI = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];

function execAsync(cmd: string, cwd: string): Promise<{ out: string; err: string | null }> {
  return new Promise((resolve) => {
    exec(cmd, { encoding: "utf8", timeout: 5000, cwd }, (error, stdout, stderr) => {
      resolve({ out: error ? "" : stdout, err: error ? (stderr || error.message) : null });
    });
  });
}

async function contaCommitPerGiorno(cwd: string): Promise<{ label: string; value: number }[]> {
  const { out } = await execAsync(
    'git log --since="7 days ago" --pretty=format:"%ad" --date=format:"%w"',
    cwd
  );
  const conteggio = [0, 0, 0, 0, 0, 0, 0];
  for (const riga of out.split("\n")) {
    const g = Number.parseInt(riga.trim(), 10);
    if (!Number.isNaN(g)) conteggio[g] += 1;
  }
  const oggi = new Date().getDay();
  const risultato: { label: string; value: number }[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const g = (oggi - i + 7) % 7;
    risultato.push({ label: GIORNI[g], value: conteggio[g] });
  }
  return risultato;
}

async function contaTotalCommit(cwd: string): Promise<number> {
  const { out } = await execAsync("git rev-list --count HEAD", cwd);
  return Number.parseInt(out.trim(), 10) || 0;
}

async function isGitRepo(cwd: string): Promise<boolean> {
  const { out } = await execAsync("git rev-parse --git-dir", cwd);
  return out.trim().length > 0;
}

// Trova tutte le repo git dirette dentro una cartella contenitore
async function trovaRepo(basePath: string): Promise<string[]> {
  let entries: string[];
  try {
    entries = await readdir(basePath);
  } catch {
    return [];
  }
  const repos: string[] = [];
  await Promise.all(
    entries.map(async (entry) => {
      const full = join(basePath, entry);
      let s;
      try {
        s = await stat(full);
      } catch {
        return;
      }
      if (s.isDirectory() && await isGitRepo(full)) {
        repos.push(full);
      }
    })
  );
  return repos.sort();
}

async function raccogliFile(dir: string): Promise<string[]> {
  const files: string[] = [];
  let entries: string[];
  try {
    entries = await readdir(dir);
  } catch {
    return files;
  }
  for (const entry of entries) {
    if (entry === "node_modules" || entry === ".git" || entry === "dist") continue;
    const full = join(dir, entry);
    let s;
    try {
      s = await stat(full);
    } catch {
      continue;
    }
    if (s.isDirectory()) {
      files.push(...(await raccogliFile(full)));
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

async function getUltimiCommit(cwd: string): Promise<string[]> {
  const { out } = await execAsync('git log -5 --pretty=format:"%h %s"', cwd);
  return out.split("\n").filter(Boolean);
}

// Aggrega commit per giorno da più repo
function aggrega(
  tutti: { label: string; value: number }[][]
): { label: string; value: number }[] {
  if (tutti.length === 0) return GIORNI.map((g) => ({ label: g, value: 0 }));
  const base = tutti[0].map((item) => ({ ...item }));
  for (let r = 1; r < tutti.length; r++) {
    for (let i = 0; i < base.length; i++) {
      base[i].value += tutti[r][i]?.value ?? 0;
    }
  }
  return base;
}

async function raccogliStats(): Promise<GitStats> {
  const basePath = process.env.STATS_PATH || ".";

  // Controlla se basePath è direttamente una repo
  const isRepo = await isGitRepo(basePath);

  if (isRepo) {
    // Modalità singola repo
    const [commitPerGiorno, totalCommit, files, ultimiCommit] = await Promise.all([
      contaCommitPerGiorno(basePath),
      contaTotalCommit(basePath),
      raccogliFile(basePath),
      getUltimiCommit(basePath),
    ]);
    return {
      commitPerGiorno,
      totalCommit,
      totalFile: files.length,
      lingue: contaLingue(files),
      ultimiCommit,
    };
  }

  // Modalità cartella contenitore — cerca repo nelle sottocartelle
  const repos = await trovaRepo(basePath);

  if (repos.length === 0) {
    return {
      commitPerGiorno: GIORNI.map((g) => ({ label: g, value: 0 })),
      totalCommit: 0,
      totalFile: 0,
      lingue: [],
      ultimiCommit: [],
      error: `Nessuna repo git trovata in "${basePath}". Controlla STATS_PATH nel .env.`,
    };
  }

  // Aggrega dati da tutte le repo in parallelo
  const risultati = await Promise.all(
    repos.map(async (repo) => {
      const [cpg, tc, files, uc] = await Promise.all([
        contaCommitPerGiorno(repo),
        contaTotalCommit(repo),
        raccogliFile(repo),
        getUltimiCommit(repo),
      ]);
      return { cpg, tc, files, uc };
    })
  );

  const allFiles = risultati.flatMap((r) => r.files);
  // Ultimi commit recenti da tutte le repo, con nome repo
  const ultimiCommit = risultati
    .flatMap((r, i) =>
      r.uc.map((c) => `[${basename(repos[i])}] ${c}`)
    )
    .slice(0, 5);

  return {
    commitPerGiorno: aggrega(risultati.map((r) => r.cpg)),
    totalCommit: risultati.reduce((s, r) => s + r.tc, 0),
    totalFile: allFiles.length,
    lingue: contaLingue(allFiles),
    ultimiCommit,
  };
}

export function useGitStats(intervalMs = 60_000) {
  const [stats, setStats] = useState<GitStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const aggiorna = () => {
      raccogliStats().then((s) => {
        if (!cancelled) {
          setStats(s);
          setLoading(false);
        }
      });
    };

    aggiorna();
    const id = setInterval(aggiorna, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [intervalMs]);

  return { stats, loading };
}
