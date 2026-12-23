// Optional GitLab source: returns only commits that were authored by YOU.
//
// Configuration (all via environment, nothing is read when GITLAB_SOURCES is empty):
//   GITLAB_SOURCES        JSON array: [{ "host": "https://gitlab.example.org", "token": "<personal access token, scope read_api>" }]
//   GITLAB_AUTHOR_EMAILS  comma separated list of your commit e-mail addresses (a commit counts only if its author e-mail is in this list)
//   GITLAB_MAX_PAGES      pages of 100 commits per project (default 50)
//
// What counts: commits of projects you are a member of whose author e-mail is one of yours. Merge commits keep their
// parent count so the callers can leave them out of line statistics, exactly like the GitHub commits.
// What never happens: no project names, no commit messages and no tokens are logged; the token is only ever sent to the
// configured host (redirects are not followed, so it cannot leak to another host).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { adjustWith, countCall, noteSkipped, noteRemoved } from './lines.mjs';

const MAX_PAGES = Number(process.env.GITLAB_MAX_PAGES || 50);
const RETRY_MS = Number(process.env.GITLAB_RETRY_MS || 1500);

// Last known own commits per GitLab host (GITLAB_CACHE, set by run.mjs). A university or company GitLab is not always reachable from
// GitHub's runners, and without this the numbers dropped by all GitLab commits for as long as it was away. The file is committed next to the
// stats, so only what the counting needs is stored: commit id, time rounded to the hour, line counts, languages, merge and AI flag.
// No messages, no project names.
const CACHE_FILE = process.env.GITLAB_CACHE || '';
const AI = /co-authored-by:[^\n]*(claude|anthropic|copilot|chatgpt|openai|codex|gemini|cursor|aider|devin)|generated with \[?claude/i;
const hourOf = (t) => { const d = new Date(t); d.setUTCMinutes(0, 0, 0); return d.toISOString(); };
const toStored = (c, removed) => ({ oid: c.oid, at: hourOf(c.committedDate), a: c.additions, d: c.deletions, ...(c.langs ? { l: c.langs } : {}),
  ...((c.parents?.totalCount ?? 1) > 1 ? { m: 1 } : {}), ...(AI.test(c.message) ? { ai: 1 } : {}), ...(removed > 0 ? { r: removed } : {}) });
const fromStored = (x) => ({ oid: x.oid, committedDate: x.at, additions: x.a, deletions: x.d, ...(x.l ? { langs: x.l } : {}),
  message: x.ai ? 'Co-Authored-By: Claude' : '', parents: { totalCount: x.m ? 2 : 1 } });
function readCache() {
  try { if (CACHE_FILE && existsSync(CACHE_FILE)) { const j = JSON.parse(readFileSync(CACHE_FILE, 'utf8')); if (j.hosts) return j; } } catch { /* start fresh */ }
  return { hosts: {} };
}

function parseSources() {
  const raw = (process.env.GITLAB_SOURCES || '').trim();
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    return (Array.isArray(list) ? list : []).filter((s) => s && s.host && s.token).map((s) => ({ host: String(s.host).replace(/\/+$/, ''), token: String(s.token).trim() }));
  } catch { console.warn('GitLab: GITLAB_SOURCES is not valid JSON, GitLab skipped'); noteSkipped('GitLab (GITLAB_SOURCES is not valid JSON)'); return []; }
}

async function get(host, token, path) {
  let last;
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, RETRY_MS * attempt * attempt));
    try {
      const res = await fetch(`${host}/api/v4${path}`, { redirect: 'manual', headers: { 'PRIVATE-TOKEN': token } });
      if (res.status >= 300 && res.status < 400) throw new Error(`HTTP ${res.status} redirect (not followed)`);
      if (res.status === 429 || res.status >= 500) { last = new Error(`HTTP ${res.status}`); continue; }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { json: await res.json(), next: res.headers.get('x-next-page') || '' };
    } catch (e) { if (!/^HTTP (429|5)/.test(e.message) && !/fetch failed/.test(e.message)) throw e; last = e; }
  }
  throw last;
}

// file list of a large commit with line counts (GitLab only gives the diff text), so generated and vendored files can be left out
async function diffFiles(host, token, projectId, sha) {
  const files = [];
  for (let page = '1', n = 0; page && n < 30; n++) {
    countCall();
    const r = await get(host, token, `/projects/${projectId}/repository/commits/${sha}/diff?per_page=100&page=${page}`);
    for (const f of r.json) {
      let additions = 0, deletions = 0;
      for (const line of String(f.diff || '').split(String.fromCharCode(10))) { if (line[0] === '+' && !line.startsWith('+++')) additions++; else if (line[0] === '-' && !line.startsWith('---')) deletions++; }
      files.push({ path: f.new_path || f.old_path, additions, deletions });
    }
    page = r.next;
  }
  return files;
}

// own commits of one host; complete = false when anything could not be read
async function readHost(host, token, label, mine) {
  const found = new Map(); // oid -> { commit, stored }
  let complete = true, projects = 0;
  const failed = (message, what) => { complete = false; console.warn(message); noteSkipped(what); };
  try {
    const me = (await get(host, token, '/user')).json; // verifies the token and the host
    console.log(`GitLab ${label}: token ok for user ${me.username}`);
  } catch (e) {
    failed(`GitLab ${label}: skipped (${e.message}); check host and token scope read_api`, `GitLab ${label}`);
    return { found, complete, projects };
  }
  try {
    for (let page = '1'; page; ) {
      const r = await get(host, token, `/projects?membership=true&simple=true&per_page=100&page=${page}`);
      for (const p of r.json) {
        projects++;
        try {
          for (let cp = '1', n = 0; cp && n < MAX_PAGES; n++) {
            const c = await get(host, token, `/projects/${p.id}/repository/commits?all=true&with_stats=true&per_page=100&page=${cp}`);
            for (const x of c.json) {
              if (!mine.has(String(x.author_email || '').toLowerCase())) continue; // only commits authored by you
              if (found.has(x.id)) continue;
              const commit = { oid: x.id, committedDate: x.committed_date, additions: x.stats?.additions || 0, deletions: x.stats?.deletions || 0, message: x.message || '', parents: { totalCount: (x.parent_ids || []).length } };
              const counted = await adjustWith(commit, () => diffFiles(host, token, p.id, x.id));
              const removed = commit.additions + commit.deletions - counted.additions - counted.deletions;
              found.set(x.id, { commit: counted, stored: toStored(counted, removed) });
            }
            cp = c.next;
          }
        } catch (e) { failed(`GitLab ${label}: one project skipped (${e.message})`, `GitLab ${label}: one project`); }
      }
      page = r.next;
    }
  } catch (e) { failed(`GitLab ${label}: project list failed (${e.message})`, `GitLab ${label}: project list`); }
  console.log(`GitLab ${label}: ${found.size} own commits in ${projects} projects`);
  return { found, complete, projects };
}

export async function collectGitLabCommits() {
  const sources = parseSources();
  const mine = new Set((process.env.GITLAB_AUTHOR_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean));
  if (!sources.length) return [];
  if (!mine.size) { console.warn('GitLab: GITLAB_AUTHOR_EMAILS is empty, nothing is counted (only your own commits may count)'); return []; }
  const out = [], seen = new Set(), cache = readCache();
  let dirty = false;
  for (const { host, token } of sources) {
    const label = new URL(host).hostname;
    const { found, complete } = await readHost(host, token, label, mine);
    const known = cache.hosts[host];
    const kept = complete ? [] : (known?.commits || []).filter((k) => !found.has(k.oid));
    for (const { commit } of found.values()) if (!seen.has(commit.oid)) { seen.add(commit.oid); out.push(commit); }
    for (const k of kept) if (!seen.has(k.oid)) { seen.add(k.oid); noteRemoved(k.r || 0); out.push(fromStored(k)); }
    if (complete || found.size) {
      const commits = [...[...found.values()].map((x) => x.stored), ...kept].sort((a, b) => (a.oid < b.oid ? -1 : 1));
      cache.hosts[host] = { updated: complete ? new Date().toISOString().slice(0, 10) : known?.updated, commits };
      dirty = true;
    }
    if (!complete) {
      const message = kept.length
        ? `not fully readable, ${kept.length} own commit(s) kept from the last complete run (${known?.updated || 'unknown date'})`
        : found.size ? 'not fully readable, some commits may be missing from the numbers' : 'not readable and nothing stored yet: its commits are MISSING from the numbers';
      console.warn(`GitLab ${label}: ${message}`);
      console.log(`::warning title=GitLab ${label}::${message}`);
    }
  }
  if (CACHE_FILE && dirty) { try { writeFileSync(CACHE_FILE, JSON.stringify(cache)); } catch { /* the cache is optional */ } }
  return out;
}
