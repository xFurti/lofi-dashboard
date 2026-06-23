import { useState, useEffect } from "react";
import { exec } from "node:child_process";
import { readdir, stat } from "node:fs/promises";
import { join, extname, basename } from "node:path";

export interface GitStats {
  commitsByDay: { label: string; value: number }[];
  totalCommit: number;
  totalFile: number;
  languages: { label: string; value: number }[];
  recentCommits: string[];
  error?: string;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function execAsync(cmd: string, cwd: string): Promise<{ out: string; err: string | null }> {
  return new Promise((resolve) => {
    exec(cmd, { encoding: "utf8", timeout: 5000, cwd }, (error, stdout, stderr) => {
      resolve({ out: error ? "" : stdout, err: error ? (stderr || error.message) : null });
    });
  });
}

async function countCommitsByDay(cwd: string): Promise<{ label: string; value: number }[]> {
  const { out } = await execAsync(
    'git log --since="7 days ago" --pretty=format:"%ad" --date=format:"%w"',
    cwd
  );
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const line of out.split("\n")) {
    const d = Number.parseInt(line.trim(), 10);
    if (!Number.isNaN(d)) counts[d] += 1;
  }
  const today = new Date().getDay();
  const result: { label: string; value: number }[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = (today - i + 7) % 7;
    result.push({ label: DAYS[d], value: counts[d] });
  }
  return result;
}

async function countTotalCommits(cwd: string): Promise<number> {
  const { out } = await execAsync("git rev-list --count HEAD", cwd);
  return Number.parseInt(out.trim(), 10) || 0;
}

async function isGitRepo(cwd: string): Promise<boolean> {
  const { out } = await execAsync("git rev-parse --git-dir", cwd);
  return out.trim().length > 0;
}

// Find all direct git repos inside a container folder
async function findRepos(basePath: string): Promise<string[]> {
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

async function collectFiles(dir: string): Promise<string[]> {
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
      files.push(...(await collectFiles(full)));
    } else {
      files.push(full);
    }
  }
  return files;
}

function countLanguages(files: string[]): { label: string; value: number }[] {
  const map: Record<string, number> = {};
  for (const f of files) {
    const ext = extname(f).toLowerCase();
    const lang =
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
                  : "Other";
    map[lang] = (map[lang] ?? 0) + 1;
  }
  return Object.entries(map)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
}

async function getRecentCommits(cwd: string): Promise<string[]> {
  const { out } = await execAsync('git log -5 --pretty=format:"%h %s"', cwd);
  return out.split("\n").filter(Boolean);
}

// Aggregate commits per day from multiple repos
function aggregateByDay(
  all: { label: string; value: number }[][]
): { label: string; value: number }[] {
  if (all.length === 0) return DAYS.map((d) => ({ label: d, value: 0 }));
  const base = all[0].map((item) => ({ ...item }));
  for (let r = 1; r < all.length; r++) {
    for (let i = 0; i < base.length; i++) {
      base[i].value += all[r][i]?.value ?? 0;
    }
  }
  return base;
}

async function collectStats(): Promise<GitStats> {
  const basePath = process.env.STATS_PATH || ".";

  // Check if basePath is directly a git repo
  const isRepo = await isGitRepo(basePath);

  if (isRepo) {
    // Single repo mode
    const [commitsByDay, totalCommit, files, recentCommits] = await Promise.all([
      countCommitsByDay(basePath),
      countTotalCommits(basePath),
      collectFiles(basePath),
      getRecentCommits(basePath),
    ]);
    return {
      commitsByDay,
      totalCommit,
      totalFile: files.length,
      languages: countLanguages(files),
      recentCommits,
    };
  }

  // Container folder mode — find repos in subdirectories
  const repos = await findRepos(basePath);

  if (repos.length === 0) {
    return {
      commitsByDay: DAYS.map((d) => ({ label: d, value: 0 })),
      totalCommit: 0,
      totalFile: 0,
      languages: [],
      recentCommits: [],
      error: `No git repos found in "${basePath}". Check STATS_PATH in your .env file.`,
    };
  }

  // Aggregate data from all repos in parallel
  const results = await Promise.all(
    repos.map(async (repo) => {
      const [cbd, tc, files, rc] = await Promise.all([
        countCommitsByDay(repo),
        countTotalCommits(repo),
        collectFiles(repo),
        getRecentCommits(repo),
      ]);
      return { cbd, tc, files, rc };
    })
  );

  const allFiles = results.flatMap((r) => r.files);
  // Recent commits from all repos, prefixed with repo name
  const recentCommits = results
    .flatMap((r, i) =>
      r.rc.map((c) => `[${basename(repos[i])}] ${c}`)
    )
    .slice(0, 5);

  return {
    commitsByDay: aggregateByDay(results.map((r) => r.cbd)),
    totalCommit: results.reduce((s, r) => s + r.tc, 0),
    totalFile: allFiles.length,
    languages: countLanguages(allFiles),
    recentCommits,
  };
}

export function useGitStats(intervalMs = 60_000) {
  const [stats, setStats] = useState<GitStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const update = () => {
      collectStats().then((s) => {
        if (!cancelled) {
          setStats(s);
          setLoading(false);
        }
      });
    };

    update();
    const id = setInterval(update, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [intervalMs]);

  return { stats, loading };
}
