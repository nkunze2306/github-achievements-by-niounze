// Reads the commits of one branch (only yours), newest first, and hands every commit to onCommit.
//
// GitHub sometimes answers the line counts of a huge commit with SERVICE_UNAVAILABLE ("The additions count for this commit is
// unavailable"). The whole page query fails then. Before, that one error skipped the entire repository: every later page and every
// other branch, run after run, so new work in that repo never showed up. Now:
//   1. the full page (100 commits) is asked again, then the same place is read in small pages (10 commits), so one bad commit spoils 10, not 100
//   2. a small page that still fails is read WITHOUT line counts and the numbers of those few commits come from the REST API
//      (each commit only once per run, within the API call budget of lines.mjs)
//   3. a commit whose numbers cannot be read at all still counts as a commit, with 0 lines (and is reported)
import { commitFiles, noteDegraded, noteUnreadable, noteSkipped, budgetLeft } from './lines.mjs';

const SMALL = 10; // page size after a full page failed: the one bad commit then spoils 10 commits, not 100
const query = (withLines, size) => `query($owner:String!,$name:String!,$ref:String!,$id:ID!,$after:String){ repository(owner:$owner,name:$name){
  ref(qualifiedName:$ref){ target{ ... on Commit{ history(first:${size},after:$after,author:{id:$id}){ pageInfo{hasNextPage endCursor}
    nodes{ oid committedDate ${withLines ? 'additions deletions ' : ''}message parents{totalCount} } } } } } } }`;
const UNAVAILABLE = /SERVICE_UNAVAILABLE|count for this commit is unavailable|timed out/i; // GitHub's own hiccups, not a rate limit or a bad query
const RETRY_MS = Number(process.env.HISTORY_RETRY_MS || 1500);
const pick = (data) => data.repository?.ref?.target?.history;
const SMALLER = Symbol('smaller pages');

// the same commit sits on many branches and in forks: read from REST once per run
const resolved = new Map();
async function fromRest(repo, c) {
  if ((c.parents?.totalCount ?? 1) > 1) { c.additions = 0; c.deletions = 0; return; } // merge commits are not counted anyway
  let r = resolved.get(c.oid);
  if (!r) {
    if (!budgetLeft()) { c.additions = 0; c.deletions = 0; noteUnreadable(repo, c.oid, 'call budget used up'); return; }
    const files = await commitFiles(repo, c.oid);
    if (!files) { c.additions = 0; c.deletions = 0; noteUnreadable(repo, c.oid); return; }
    r = { files, additions: files.reduce((s, f) => s + f.additions, 0), deletions: files.reduce((s, f) => s + f.deletions, 0) };
    resolved.set(c.oid, r);
  }
  c.files = r.files; c.additions = r.additions; c.deletions = r.deletions;
}

async function readPage(gql, repo, vars, size) {
  const attempts = size > SMALL ? 2 : 3;
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, RETRY_MS * attempt));
    try { return pick(await gql(query(true, size), vars)); } catch (e) { if (!UNAVAILABLE.test(e.message)) throw e; }
  }
  if (size > SMALL) return SMALLER; // read the same place again in small pages
  const h = pick(await gql(query(false, size), vars)); // small page, still failing: without line counts, numbers per commit from REST
  if (!h) return h;
  noteDegraded();
  for (const c of h.nodes) await fromRest(repo, c);
  return h;
}

export async function readHistory({ gql, repo, branch, userId, maxPages, onCommit }) {
  const [owner, name] = repo.split('/');
  let after = null, size = 100, read = 0;
  while (read < maxPages * 100) {
    const h = await readPage(gql, repo, { owner, name, ref: `refs/heads/${branch}`, id: userId, after }, size);
    if (h === SMALLER) { size = SMALL; continue; }
    if (!h) break;
    for (const c of h.nodes) await onCommit(c);
    read += h.nodes.length;
    if (!h.pageInfo.hasNextPage) break;
    after = h.pageInfo.endCursor;
  }
}

// a repo or branch that could not be read: warning in the log AND an annotation on the run page (before it was only a line deep in the log)
export function reportSkipped(label, e) {
  const msg = String(e?.message || e).slice(0, 160);
  console.warn(`übersprungen: ${label}: ${msg}`);
  noteSkipped(label); // makes the daily full recount fail instead of staying green
  console.log(`::warning title=Not counted: ${label}::${msg.replace(/[\r\n%]/g, ' ')}`);
}
