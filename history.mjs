// Reads the commits of one branch (only yours), newest first, and hands every commit to onCommit.
//
// GitHub sometimes answers the line counts of a huge commit with SERVICE_UNAVAILABLE ("The additions count for this commit is
// unavailable"). The whole page query fails then. Before, that one error skipped the entire repository: every later page and every
// other branch, run after run, so new work in that repo never showed up. Now:
//   1. the page is asked again (the error is not stable, it hits different commits on different tries)
//   2. if that does not help, the page is read WITHOUT line counts and the numbers of each commit come from the REST API
//   3. a commit whose numbers cannot be read at all still counts as a commit, with 0 lines (and is reported)
import { commitFiles, noteDegraded, noteUnreadable, noteSkipped } from './lines.mjs';

const query = (withLines) => `query($owner:String!,$name:String!,$ref:String!,$id:ID!,$after:String){ repository(owner:$owner,name:$name){
  ref(qualifiedName:$ref){ target{ ... on Commit{ history(first:100,after:$after,author:{id:$id}){ pageInfo{hasNextPage endCursor}
    nodes{ oid committedDate ${withLines ? 'additions deletions ' : ''}message parents{totalCount} } } } } } } }`;
const UNAVAILABLE = /SERVICE_UNAVAILABLE|count for this commit is unavailable|timed out/i; // GitHub's own hiccups, not a rate limit or a bad query
const RETRY_MS = Number(process.env.HISTORY_RETRY_MS || 1500);
const pick = (data) => data.repository?.ref?.target?.history;

async function readPage(gql, repo, vars) {
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, RETRY_MS * attempt));
    try { return pick(await gql(query(true), vars)); } catch (e) { if (!UNAVAILABLE.test(e.message)) throw e; }
  }
  const h = pick(await gql(query(false), vars));
  if (!h) return h;
  noteDegraded();
  for (const c of h.nodes) {
    if ((c.parents?.totalCount ?? 1) > 1) { c.additions = 0; c.deletions = 0; continue; } // merge commits are not counted anyway
    const files = await commitFiles(repo, c.oid);
    if (files) { c.files = files; c.additions = files.reduce((s, f) => s + f.additions, 0); c.deletions = files.reduce((s, f) => s + f.deletions, 0); }
    else { c.additions = 0; c.deletions = 0; noteUnreadable(repo, c.oid); }
  }
  return h;
}

export async function readHistory({ gql, repo, branch, userId, maxPages, onCommit }) {
  const [owner, name] = repo.split('/');
  let after = null;
  for (let page = 0; page < maxPages; page++) {
    const h = await readPage(gql, repo, { owner, name, ref: `refs/heads/${branch}`, id: userId, after });
    if (!h) break;
    for (const c of h.nodes) await onCommit(c);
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
