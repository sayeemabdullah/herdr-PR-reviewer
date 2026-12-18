# Changelog

## 0.11.0

- **New: turn reviewing off and on.** Press <kbd>w</kbd> in PR Panel (any tab), or Settings → **Reviewing**. While paused the watcher keeps running but starts no new reviews, and the top line shows `⏸ paused`. Reviews already in the Inbox stay. `enabled` also works on one repo.
- **New: a daily limit.** `maxReviewsPerDay` (Settings → **Most reviews a day**, `0` = no limit) caps how many reviews the watcher starts per local day. PRs over the limit wait until tomorrow. Reviews you start yourself don't count. The top line shows `3/10 today`.
- **Changed: CI no longer runs the macOS test job.** GitHub's macOS runners never started it. Tests still run on Linux with Node 22 and 24.

## 0.10.2

- **Fixed: a PR you were just asked to review could wait half an hour or more.** The watcher found requests with GitHub's search, whose index can run an hour behind: a new request was
  missing and one you had already answered still showed. It now also asks GitHub directly for the newest 100 open PRs of each watched repo, so a request is seen on the next check
  (every "Check every" seconds). Search still runs too, for repos you haven't listed.
- **Fixed: <kbd>n</kbd> (review a link) did nothing on most tabs.** It only worked in the Inbox, so pressing it on Repos, Settings, History or Update seemed dead. It now works on every
  tab, and the bottom line lists it everywhere.

## 0.10.1

- **Fixed: an author asking you for a review again was ignored.** If you had posted a review and the author re-requested you without pushing a new commit, the watcher
  skipped the PR as "already reviewed", so you had to paste its link. It now notices the re-request and reviews again (it goes to the Inbox, or posts, per your Final word).
- **Changed: recheck time is in seconds.** `recheckHours` is now `recheckSeconds` (Settings: "Recheck after (seconds)", 30 to 30 days). Configs that still say
  `recheckHours` keep working and mean the same time. The watcher only looks every "Check every" seconds, so it can't be quicker than that.
- **Fixed: <kbd>o</kbd> (open in browser) could close PR Panel.** Where there is no browser opener (`xdg-open`), the panel crashed. It now says so and shows the link. <kbd>o</kbd>
  also says when there is nothing to open, and a key that breaks no longer closes the panel, it shows the error. While a post or an install is running the bottom line now says keys are off.
- **New: a pinned warning when the panel is out of date.** After an update, the panel you already have open keeps running the old version. A yellow bar now stays on the top line
  of every screen: "still running the old version, press q and reopen". It appears from the first version that has it, so open the panel once more after this update.

## 0.10.0

- **New: review a whole stack from one link.** Press <kbd>n</kbd> and paste a stacked pull requests link (`…/stack/123`), or pass it to `src/review.js`. Every open PR in it
  is reviewed one after another, bottom first, each told its place in the stack. Reviews land in the Inbox as drafts.

## 0.9.1

- **Fixed: posting a review no longer freezes PR Panel.** It used to lock the panel for a few seconds, with only <kbd>q</kbd> working. Posting now runs in the background:
  keys keep working, the row shows `posting…`, and a second post, edit or discard of the same review is refused until it finishes.
- **Fixed: "Resolve fixed" now works on labelled comments.** A fixed comment that had a `blocker` or `nit` label was matched against text that was never posted, so its
  thread was never resolved. Found by running real reviews on a GitHub test repo.
- **Fixed: earlier comments are no longer forgotten.** After a review that only added new comments, older comments that were still open were lost, so they could never
  be marked fixed later. Comments that still stand are now remembered (the newest 40).

## 0.9.0

- **New: recheck any PR from History.** Pick a row with <kbd>↑</kbd><kbd>↓</kbd> and press <kbd>r</kbd> (or <kbd>⏎</kbd>) to review that PR again from scratch.
  The new review goes to the Inbox as a draft; nothing is posted until you say so. <kbd>o</kbd> opens the PR in the browser.
  In History, <kbd>r</kbd> now means recheck instead of jumping to Repos (the other tab keys still work).
- **New, off by default: recheck after replies.** Turn on `recheck` (Settings: "Recheck replies") and a PR you reviewed is looked at again after
  `recheckHours` (default 24) when the author replied to one of your comments or resolved it, even with no new commit. The AI sees its earlier review,
  the replies and how many threads are resolved, and approves if nothing important is left. It follows your Final word setting, and shows in the Inbox
  tagged `recheck`. Closed or merged PRs, approvals and unchanged threads are skipped.

## 0.8.1

- **Fixed: keys sometimes did nothing in PR Panel.** Opening the Update tab asked GitHub and herdr in a way that froze the whole panel until they
  answered, so <kbd>q</kbd>, <kbd>r</kbd>, <kbd>s</kbd>, <kbd>n</kbd> and <kbd>?</kbd> seemed dead. The panel now asks in the background and keeps working
  (the tab says "looking at GitHub…"). While a post or an install is running, <kbd>q</kbd> still quits.
- **Fixed: inside a review, <kbd>n</kbd>, <kbd>s</kbd>, <kbd>h</kbd>, <kbd>u</kbd> and <kbd>?</kbd> did nothing.** They work there now. (<kbd>r</kbd> still sets the verdict to
  request changes, as shown at the bottom.) Also, the key you press to close the help screen is no longer swallowed.

## 0.8.0

- **Reviews link back to the project.** The note at the bottom of a posted review now reads "AI-assisted review via
  [herdr pr-reviewer](https://github.com/sayeemabdullah/herdr-PR-reviewer)". Reviews posted with the old plain note are still ignored when reading what others said.
- **History shows how many are done.** `History 12` on the tab, and the footer says how many were posted, drafted, discarded or failed.
- **A livelier Inbox.** A **REVIEWING NOW** block lists the reviews running at this moment, with a spinner, how long each has run, and
  whether it came from **a link you gave** or was **found by the watcher**. The tab shows `Inbox 3 ⟳2`. Finished reviews are tagged
  `link` or `auto`, and the preview says "added by link". Reviews written before this update show no tag.

## 0.7.0

- **Update tab.** PR Panel has a fifth tab, **Update** (`u`): the version you have, the newest release with its release notes, and
  `Enter` to install it. A `↑0.7.0` on the tab (and one notification per version) says a newer release exists. It checks about
  every 6 hours while the watcher runs, or when you press `c`.
- **Automatic updates (opt-in).** `"autoUpdate": true`, or `a` in the Update tab: the watcher installs a newer release by itself when no
  review is running, then restarts on the new version. Off by default. Only published `vX.Y.Z` releases of this repo, only newer ones, never a plugin
  linked from a local folder; if the installed version isn't the one asked for, the old one is put back.
- `pr-panel update` says whether there is a newer release; `pr-panel update --install` installs it. New settings: `checkForUpdates` (on), `autoUpdate` (off).

## 0.6.0

- **Changed: only the repos you list are reviewed.** Before, a PR you were asked to review in a repo you never added was reviewed too.
  Now it is ignored unless you turn on `"onlyListedRepos": false` (Settings → **Which repos**). If you rely on the old behaviour,
  set that, or add the repos in the Repos tab. With no repos listed, the watcher waits and PR Panel tells you to add one.
- **Many more settings in PR Panel.** The Settings tab now also has: your own instructions, the smarter-model options (cheap effort,
  what counts as small, risky and docs paths), the diff limit and most parts, paths left out of the diff, the time limit per review,
  repos to never review, authors to skip, and start with herdr. Lists are typed as comma separated text.

## 0.5.0

- **Smarter model choice (opt-in).** With `"smartModel": true`, docs-only PRs and small ones (at most 3 files and 60 lines)
  are reviewed by a cheaper model (`cheapModel`, default Sonnet at medium effort). Big PRs, and any PR that touches a risky path
  (auth, security, migrations, SQL, workflows, `package.json`, secrets...), keep your model and effort. The inbox header says which
  model reviewed and why. Also in the Settings tab.
- **Security policy.** `SECURITY.md` says how to report a problem privately and what counts as one.
- **README brought up to date** with 0.4.0: big PRs are reviewed in parts, `REVIEW.md`, `pr-panel doctor`, and the inbox keys.

## 0.4.0

- **`pr-panel doctor`.** Runs a tiny review (a one-line PR with a planted bug) on Claude Code and says what to fix if it
  fails: not installed, not signed in, timed out, or an answer the reviewer can't read. Also an action, `pr-reviewer.doctor`.
  Errors from the Claude command now show the end of its output, where the reason is.
- **Resolve fixed comments (opt-in).** With `"resolveFixed": true`, a re-review numbers its earlier comments and the AI names the ones the
  new commits clearly fixed. The inbox lists them (press `x` to turn it off for that review) and posting also marks those threads
  resolved on GitHub. Only your own open threads with the same file and text are touched.
- **Big PRs are reviewed in parts.** A diff over `maxDiffChars` used to be cut off. Now it is split into passes of whole
  files (at most `maxParts`, default 4), each reviewed on its own and merged: strictest verdict, all comments, each
  part's summary. Off with `"splitLarge": false`. Each part is a full AI run, so a big PR costs that many reviews.
- **How long each review took.** History has a TOOK column and the inbox header says "in 42s".
- **Severity on every comment.** The AI marks each comment `blocker`, `important` or `nit`. The inbox lists blockers first
  and tags them, posted comments say `**blocker:**` or `**nit:**`, and the new `minSeverity` setting (also in the Settings tab)
  hides what's below a level. The summary is always kept.
- **Multi-line suggestions.** A fix can now replace several lines (`start_line`), not just one. A suggestion that can't
  be applied where it lands (whole-file comment, line outside the diff, a range that crosses a gap) is shown as
  plain code instead of a button that would change the wrong lines.
- **Review rules in the repo.** A `REVIEW.md` (or `.github/REVIEW.md`) in a repo is followed by every review of it.
  Read from the PR's base branch, never from the PR itself. Off with `"repoRules": false`, or in the Settings tab.

## 0.3.0

- **PR Panel.** The inbox is now PR Panel, with four tabs: Inbox, Repos, Settings and History. Move with
  Tab or `i` `r` `s` `h`; the bottom line shows the keys you can use, `?` shows them all.
- **Repos tab.** Add a repo by picking from your GitHub repos (type to search), or type owner/repo or paste
  a link, then choose every PR or only when asked. Remove with `x`. Final word and model per repo.
- **Settings tab.** Model, effort, final word, polling and more, saved straight to `config.json`; a change
  that would break the config isn't saved.
- **`pr-inbox` is now `pr-panel`.** The command is swapped for you when herdr starts. The action is
  `pr-reviewer.panel`; `pr-reviewer.inbox` still works.
- **Reviews use Opus at high effort.** `--restricted` ignores your Claude settings, so reviews were quietly
  running on the default model. Now set explicitly with `"model"` and `"effort"` (also per repo), and
  changeable in the Settings tab.
- **Findings on the lines they're about.** The AI is told exactly which lines it can comment on. A finding
  that doesn't fit a changed line is posted as a comment on the whole file instead of being lost.
- **PR Reviewer in herdr's agent list.** The watcher shows "reviewing …", "3 waiting" (needs you) or
  "inbox empty".
- **Safe mode.** Reviews run with Claude Code's `--safe-mode`: no `CLAUDE.md` from the PR, no hooks,
  skills or plugins.

## 0.2.0

- **Reviews read the code, not just the diff.** The PR is checked out (read-only) and the AI can open
  any file, so big PRs whose diff gets truncated are still reviewed properly. Turn off with `"readCode": false`.
- **Follow-up reviews.** After new commits, the AI gets its previous review and the changes since, says
  what's fixed, and doesn't repeat itself.
- **Doesn't repeat other reviewers.** Existing review comments on the PR are included.
- **One-click fixes.** Inline comments can include GitHub `suggestion` blocks.
- **`ignorePaths`.** Lockfiles, minified and build output are left out of the diff by default.
- **Locked-down AI.** The default commands use Claude Code's `--restricted` and `--strict-mcp-config`:
  no shell or code-running tools, none of your settings or MCP servers, file access limited to the checkout.
- **Parallel reviews.** The watcher runs up to `maxParallel` (2) reviews at once.
- **`pr-inbox` that survives updates.** New action `pr-reviewer.install-cli`.
- **New inbox.** Arrow keys, preview, scrolling, turn single comments on/off, verdict keys, Markdown
  editing, new-commit warnings, background reviews by URL, history.
- Tests for the manifest, prompt, diff filtering and checkout.
- README redesign: logos, badges, inbox screenshot, flow diagram, feature grid, collapsible keys and settings.
- Node 22 or newer (Node 20 is end-of-life).

## 0.1.0

- First release: watcher, AI review drafts, inbox, final word on/off, per-repo `review: all | requested`.
