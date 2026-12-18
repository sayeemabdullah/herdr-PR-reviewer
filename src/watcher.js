// Poll loop: reviews the open PRs your config asks for (see listPRsToReview in lib.js).
import fs from "node:fs";
import {
  CONFIG_FILE, HERDR, WATCHER_FILE, currentUser, getReviewed, headSha, reRequestedSince, recheckDue, threadActivity, listActiveReviews, listDrafts, listPRsToReview,
  countReview, limitReached, loadConfig, markReviewed, prKey, reviewPR, run, settingsFor, sleep, writeLauncher,
} from "./lib.js";
import { createReporter, releaseAgent, statusFor } from "./agent-status.js";
import { autoUpdateStep, restartRequested, restartWatcher } from "./update.js";

writeLauncher();

const MAX_ATTEMPTS = 3;
const lastLook = new Map(); // PR key → when the recheck last asked GitHub (ms), so one PR is asked about at most once per recheckSeconds
const PANE = process.env.HERDR_PANE_ID;
const ts = () => new Date().toLocaleTimeString();
const log = (...a) => console.log(`[${ts()}]`, ...a);

fs.writeFileSync(WATCHER_FILE, JSON.stringify({ pid: process.pid, paneId: PANE ?? null }));
const cleanup = () => {
  try {
    if (JSON.parse(fs.readFileSync(WATCHER_FILE, "utf8")).pid === process.pid) fs.rmSync(WATCHER_FILE);
  } catch {}
};
process.on("exit", () => { releaseAgent(PANE); cleanup(); });
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => process.exit(0));

// Show up in herdr's agent list as "PR Reviewer": working / N waiting / inbox empty.
// Refreshed every few seconds too, so posting from the inbox shows up right away.
const report = createReporter(PANE);
const reportStatus = () => {
  try {
    report(statusFor({ drafts: listDrafts(), active: listActiveReviews() }));
  } catch {}
};
setInterval(reportStatus, 5000).unref();

/** Inbox section: shown in this pane and in its herdr label, e.g. "PR watcher · 2 waiting". */
let lastInbox = "";
function showInbox() {
  reportStatus();
  const drafts = listDrafts();
  if (PANE) run(HERDR, ["pane", "rename", PANE, `PR watcher · ${drafts.length} waiting`], { allowFail: true });
  const text = drafts.length
    ? `Inbox — ${drafts.length} waiting for your final word (open PR Panel: prefix+i, pr-panel, or herdr plugin action invoke pr-reviewer.panel):\n` +
      drafts.map((d) => `   • ${d.repo}#${d.number}  ${d.verdict.toUpperCase()}  ${d.title}`).join("\n")
    : "Inbox — empty";
  if (text !== lastInbox) console.log(`\n${text}\n`);
  lastInbox = text;
}

/** After an update: start a fresh watcher on the new code, once no review is running. */
function restartIfUpdated() {
  if (!restartRequested() || listActiveReviews().length) return;
  log("Updated: restarting the watcher on the new version.");
  restartWatcher();
  process.exit(0);
}

/** Sleep, but notice an update (and restart) within a few seconds instead of after the whole wait. */
async function wait(ms) {
  for (let waited = 0; waited < ms; waited += 3000) {
    restartIfUpdated();
    await sleep(Math.min(3000, ms - waited));
  }
}

console.log("PR Reviewer watcher — reviews PRs you're added to, and every PR in repos set to \"all\". Ctrl+C to stop.\n");

while (true) {
  let cfg;
  try {
    cfg = loadConfig();
  } catch (e) {
    log(`config error in ${CONFIG_FILE}: ${e.message}`);
    await wait(30_000);
    continue;
  }
  restartIfUpdated();
  const update = autoUpdateStep(cfg);
  if (["notified", "updated"].includes(update) || update.startsWith("failed")) log(`update: ${update}`);
  restartIfUpdated();

  if (!cfg.enabled) {
    log("Reviewing is paused (Settings → Reviewing). Nothing new is reviewed until you turn it on.");
    showInbox();
    await wait(10_000);
    continue;
  }

  if (cfg.missing) {
    log("No repos to watch yet. Open PR Panel, go to Repos (r) and press a to add one.");
    await wait(30_000);
    continue;
  }

  let prs = [];
  try {
    prs = listPRsToReview(cfg);
  } catch (e) {
    log(`GitHub search failed: ${e.message}`);
  }
  // Work out what needs a review this round.
  const reviewed = getReviewed();
  const jobs = [];
  for (const pr of prs) {
    const s = settingsFor(cfg, pr.repo);
    const key = prKey(pr.repo, pr.number);
    if (s.enabled === false) continue;
    if (s.skipDrafts && pr.isDraft) continue;
    if (s.ignoreAuthors.includes(pr.author?.login ?? "")) continue;

    let sha;
    try {
      sha = headSha(pr.repo, pr.number);
    } catch (e) {
      log(`${key}: ${e.message}`);
      continue;
    }
    const prev = reviewed[key];
    if (prev?.status === "failed") {
      // `sha` keeps the last *successful* review (for follow-ups); failures track failedSha.
      if ((prev.failedSha ?? prev.sha) === sha && (prev.attempts ?? 0) >= MAX_ATTEMPTS) continue;
    } else if (prev) {
      if (prev.sha === sha) {
        // Same commit as the review we posted, but you're on the requested list again: the author asked for another look.
        let again = false;
        try { again = pr.requested && prev.status === "posted" && reRequestedSince(pr.repo, pr.number, currentUser(), prev.at); } catch {}
        if (!again) continue;
        log(`${key}: you were asked to review again`);
      } else if (!s.rereviewOnPush) continue;
    }
    jobs.push({ pr, key, sha, prev });
  }

  // Recheck: PRs we posted on, where the author may have replied or resolved a comment since. Not tied to the PR list above, because
  // once you've reviewed a PR it is no longer "waiting for your review".
  for (const [key, prev] of Object.entries(reviewed)) {
    const m = /^(.+)#(\d+)$/.exec(key);
    if (!m || jobs.some((j) => j.key === key)) continue;
    const [, repo, num] = m;
    const s = settingsFor(cfg, repo);
    if (s.enabled === false || cfg.ignoreRepos.some((r) => r.toLowerCase() === repo) || !recheckDue(prev, s, Date.now(), lastLook.get(key) ?? 0)) continue;
    lastLook.set(key, Date.now());
    const t = threadActivity(repo, num);
    if (!t) continue;
    if (t.state !== "OPEN") { lastLook.set(key, Infinity); continue; } // closed or merged: nothing to recheck
    if (t.sig === (prev.recheckSig ?? "0/0") || t.sig === "0/0") continue; // nothing new since the last look
    let sha;
    try { sha = headSha(repo, num); } catch { continue; }
    if (sha !== prev.sha) continue; // a new commit is the normal re-review's job
    jobs.push({ pr: { repo, number: Number(num), title: key }, key, sha, prev, recheck: t.sig });
  }

  // Run them, up to maxParallel at a time, so one slow review doesn't hold up the rest.
  const runJob = async ({ pr, key, sha, prev, recheck }) => {
    const tag = (...a) => log(`[${key}]`, ...a);
    countReview();
    tag(recheck ? "rechecking: the author replied or resolved a comment" : `reviewing "${pr.title}"`);
    setTimeout(reportStatus, 200); // the review's lock file exists by now → "working"
    try {
      const r = await reviewPR(cfg, pr.repo, pr.number, { log: (m) => tag(String(m).trim()), ...(recheck ? { recheck: true, source: "recheck" } : {}) });
      if (recheck && !r.skipped) markReviewed(key, { recheckSig: recheck });
      if (r.skipped) tag(`skipped: ${r.skipped}`);
      else tag(`${r.status}: ${r.event ?? r.draft.verdict} (${r.draft.comments.length} inline comments)`);
    } catch (e) {
      const attempts = prev?.status === "failed" && (prev.failedSha ?? prev.sha) === sha ? (prev.attempts ?? 0) + 1 : 1;
      markReviewed(key, { status: "failed", failedSha: sha, attempts, error: e.message });
      tag(`FAILED (attempt ${attempts}/${MAX_ATTEMPTS}): ${e.message}`);
    }
    showInbox();
  };
  const queue = [...jobs];
  const workers = Array.from({ length: Math.max(1, Math.min(cfg.maxParallel ?? 2, queue.length)) }, async () => {
    while (queue.length) {
      if (limitReached(loadConfig())) { log(`Daily limit reached (${cfg.maxReviewsPerDay}): ${queue.length} PR(s) wait until tomorrow or a higher limit.`); break; }
      await runJob(queue.shift());
    }
  });
  await Promise.all(workers);
  showInbox();
  log(`checked ${prs.length} PR(s); next check in ${cfg.pollSeconds}s`);
  await wait(cfg.pollSeconds * 1000);
}
