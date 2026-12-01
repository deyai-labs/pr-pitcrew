# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.5.3] - 2026-12-01

### Changed

- **One model call fewer per run.** OpenCode gave each session a title with an extra call to the
  review model, with the prompt and the whole diff as input. The generated configuration now
  disables the hidden `title` agent.
- **The job log shows the exact token use.** "Publish the agent's steps" writes one line that starts
  with `Token use:`: model calls, input with its cached part, output with its reasoning, and the
  cost if the endpoint publishes prices.

### Fixed

- **The token count in the transcript header includes the cache and the reasoning.** OpenCode
  stores input without cached tokens and output without reasoning, so the header showed too little
  on a run with a warm cache.

## [1.5.2] - 2026-12-01

### Fixed

- **The agents work again on small self-hosted runners.** Before OpenCode loads the report tool,
  it installs `@opencode-ai/plugin` inside its own process. Since 2026-12-01 that install takes
  minutes and more than 1 GB of memory. On a VM with 2 vCPUs and 1.5 GB the runtime never sent its
  first request: the log stopped after the agent's name, and the kernel killed the runtime. The
  action now installs the same package at the same pinned version with npm before the agent
  starts, and OpenCode skips its own install.
- **A hanging runtime no longer holds the job until its timeout.** The recovery turns
  (`run --continue`) and the session reads had no time limit. They now stop after 120 s (a turn,
  `PITCREW_TURN_TIMEOUT` changes it) or 2 minutes (a read), and the report is still published.
- **An agent stopped at its deadline counts as a timeout again.** The runtime ignores SIGINT while
  its main thread is busy, so `timeout` killed it with SIGKILL (exit 137) and the step failed. Exit
  137 after the budget now takes the timeout path. Exit 137 before it reports a likely
  out-of-memory kill.

## [1.5.1] - 2026-11-24

### Fixed

- **The reviews no longer fail each other's quality gate.** The marker under an inline finding
  named no review, so every review counted the open findings of every other review. An open
  finding of the bug review failed the design review and the security review too, and a finding
  of one review held back the same finding of another as a repetition. The marker now names the
  review: `<!-- pitcrew:finding:<review> -->`. A finding with the old marker belongs to the review
  it was posted in. Upgrade in the middle of a pull request is safe: no finding is posted twice
  or lost from its own gate.

## [1.5.0] - 2026-11-20

### Added

- **A fifth agent reviews changes to the user interface: the design review.** It holds a pull
  request against the design guidelines the repository writes down - the document its `AGENTS.md`
  or `CLAUDE.md` links to, or a file such as `DESIGN.md` - and comments at the lines that break a
  written rule: a look the direction rules out, a color used for a meaning it is reserved against,
  a state a component's section names but the change leaves out. Taste is never a finding, and
  without written guidelines it reports nothing. Check `Pitcrew / Design Review`, rerun with
  `/design`, model `PITCREW_LLM_API_MODEL_DESIGN_REVIEW`. Install it with
  [`examples/design-review.yml`](examples/design-review.yml) and narrow it to the paths that hold
  your user interface.

## [1.4.1] - 2026-11-03

### Fixed

- **The job that marks the review guide as outdated now runs on a runner without Node.** The job
  stopped with `node: command not found` on a self-hosted runner. The action now finds Node first
  and installs Node 24 when the runner has none, as the agent action does.

## [1.4.0] - 2026-11-03

### Added

- **A fourth agent helps the human review: the review guide.** Coding agents write more code, and
  people still review it. A diff does not show which changes are risky and which are routine. A
  reviewer reads every line with the same care. The review guide writes one comment per pull
  request. The comment states what changes, where an error would hurt, and the order to read. For
  each group of changes, it recommends a reading mode: read closely, check, or skim. The reviewer
  spends attention on the risky parts and skims the routine. The review guide does not replace a
  review. It reports no defects. It is not a quality gate. The reading mode comes from fixed
  questions and a fixed table. The model does not choose it freely. The comment is updated on every
  push. Install it with [`examples/review-guide.yml`](examples/review-guide.yml). See
  [`docs/review-guide.md`](docs/review-guide.md).
- **`PITCREW_GUIDE_FLOORS`** replaces the default path floors of the review guide.
  **`PITCREW_GUIDE_ON_PUSH=false`** keeps a push from starting the review guide. A push then marks
  the previous review guide as outdated.

## [1.3.1] - 2026-10-23

### Fixed

- **A merge of the base branch no longer brings its code into the review.** After a green
  review, a merge of `main` into the pull request made the next run review everything the
  merge brought in. The findings landed on the wrong pull request, and the gate failed on
  code other pull requests wrote. The incremental diff now keeps only the changes the pull
  request diff also makes.
- **A merge of the base branch with no work of its own runs no review.** When the last review
  of the agent was green, the agent does not start, nothing is posted, and the check stays
  green. When the last review failed the gate, the whole pull request is reviewed, so a merge
  cannot turn a red check green. When the base branch of the pull request changed since the
  last review, neither the cut nor the skip applies: every change since that review is
  reviewed, merged ones included. See [`docs/how-it-works.md`](docs/how-it-works.md),
  "Reviewing the same pull request twice".

## [1.3.0] - 2026-09-28

### Added

- **The reusable workflows take a `runs-on` input.** One label or a JSON array of labels, default
  `ubuntu-latest`, so a caller can pick a larger GitHub-hosted runner or a self-hosted one without
  copying the workflow. See [`docs/configuration.md`](docs/configuration.md), "Your own runners".
- **`actions/agent` installs Node when the runner has none.** Its scripts need Node 20.10 or newer,
  which GitHub-hosted runners and the Playwright image bring and a self-hosted runner may not. A
  Node that is already on `PATH` is used as it is; otherwise the action installs Node 24.

## [1.2.2] - 2026-09-25

### Changed

- **The repository moved to the `deyai-labs` organization.** The reusable workflows now call
  their actions at `deyai-labs/pr-pitcrew/...`. Up to 1.2.1 they called `RobYed/pr-pitcrew/...`,
  which works only through GitHub's redirect for the old path. Update your `uses:` lines to
  `deyai-labs/pr-pitcrew/.github/workflows/<agent>.yml@v1`. The old path keeps working as long
  as the redirect exists.

## [1.2.1] - 2026-09-09

### Fixed

- **The acceptance test runs again.** Since 1.2.0 it stopped in seconds on every repository,
  including one whose image was the documented default: the official
  `mcr.microsoft.com/playwright` images ship the browsers and delete the driver that speaks to
  them (`rm -rf /ms-playwright-agent`, upstream's last layer, in every version), so
  `actions/check-browser` refused a rig that nothing could satisfy. Before 1.2.0 the agent
  installed the driver itself mid-run, which is what 1.2.0 deliberately removed — and with it,
  unnoticed, the only thing that had been providing one.

  The workflow now installs `playwright-core` itself, before any step that carries a secret and
  at the exact version in the image tag, so driver and baked browsers cannot drift. The preflight
  is unchanged in what it does: it resolves and launches, and it still installs nothing. Consumers
  need no change; an image with its own driver still skips this through
  `PITCREW_PLAYWRIGHT_MODULE`. What it costs is one more fetch into that job — see
  [`docs/threat-model.md`](docs/threat-model.md), "The Playwright driver is installed from npm".
- The preflight's failure message no longer claims that the default image ships a driver. It
  points at the install step instead.

## [1.2.0] - 2026-09-02

### Fixed

- **A cancelled review is no longer treated as done.** The next push reviews from the last
  published report of this agent, not from the last push. Add `checks: read` to the caller
  workflow. See [`examples/bug-review.yml`](examples/bug-review.yml) and
  [`examples/security-review.yml`](examples/security-review.yml). If the lookup fails, the
  whole pull request is reviewed.

## [1.1.0] - 2026-08-27

### Added

- `PITCREW_REQUIRE_FULL_COVERAGE`, default `true`: a review that skipped changed files
  fails the check. The comment names the shortfall either way - `7 of 29 changed files
  opened`. Markdown, lockfiles and deletions are not counted.
- `PITCREW_PLAYWRIGHT_MODULE`: where the acceptance test finds Playwright, for an image
  that keeps it somewhere of its own.

### Changed

- The acceptance test refuses a `pull_request` whose author is not an `OWNER`, `MEMBER`
  or `COLLABORATOR`. Its review-request and `/acceptance` triggers are unaffected.
- On a `pull_request`, the pull request's title, body and comments no longer reach the
  model, and no comment appears until the review is published. Comment-triggered runs
  are unchanged.
- With a GitHub App, **Administration: read** is now only needed for the comment
  triggers.

### Fixed

- **Reviews open the files they report on.** A hunk is three lines of context, and a
  pass built only on hunks is not evidence. The comment says how many files were
  actually opened, and a shortfall gets one extra turn.
- **A run that reviewed nothing is no longer published as `verdict: pass`.** When the
  agent died before OpenCode had a session, the recovery turn used to invent an empty
  "no defects found".
- **A pull request opened by a bot is reviewed instead of refused.** `cursor[bot]` and
  its kind used to end with `permission: none` before the model saw the diff. Forks are
  still refused. [ADR 9](docs/adr/0009-the-pull-request-path-runs-the-cli.md) has the
  reasoning.
- **The acceptance test proves the browser before the model is called.** A missing
  Playwright driver now ends the job in seconds instead of half an hour of an agent
  improvising around a broken rig. Nothing is installed at run time.
- **A walk-through that stops early publishes what it proved.** The report is filed as
  each criterion is settled, and the agent is told when the job ends.
- **One ambiguous selector no longer ends the walk-through.** The recorder offers
  `run.outline()` and `run.pick()`, and each criterion runs in its own `try` / `catch`.
- **A failed precondition says so on the pull request** - a browser that could not be
  proven, a deployment serving somebody else's commit - instead of only in the job log.

### Security

- **Your branch no longer configures the runtime that reviews it**: no `opencode.json`,
  no `AGENTS.md` as system instructions, no tool under `.opencode/` - that last one was
  JavaScript in the process holding your model key. The agents still read your
  `AGENTS.md`; their prompts send them to it.
- The browser preflight no longer looks for its driver in the workspace, where the file
  it loads would have been the reviewed branch's own code.
- The repository token is out of the process that reads the diff, and session sharing is
  refused in the configuration rather than by an input the CLI does not have.
- **Give Pitcrew an ephemeral runner.** Report recovery reads OpenCode's newest session
  in the runner's home directory; on a reused self-hosted runner that can belong to
  another repository. See `docs/threat-model.md` and issue #11.

## [1.0.0] - 2026-08-24

First public release.

### Added

- Three agents for a pull request: **bug review** and **security review**, which read
  the diff, and an **acceptance test**, which drives the deployed application in a
  browser and records the walk-through on video.
- One reusable workflow per agent. Installing an agent is one workflow file in your
  repository; no scripts, prompts or profiles are copied.
- Any OpenAI-compatible endpoint. Endpoint, key and model id are required with no
  defaults, so an unconfigured repository stops with an error instead of billing
  somebody.
- Findings as inline review comments plus a summary comment, with `fail-on` deciding
  which severity fails the check.
- The agent's steps as a transcript in the run summary.
- Permission profiles read from this package at the pinned ref, never from the
  repository under review. Review agents get no shell; writes stay in the run directory.
- Fork pull requests refused, comment triggers included.
- Optional GitHub App identity, so comments carry your own bot name.
- `scripts/release.mjs`, `docs/threat-model.md`, and decision records under `docs/adr/`.

### Names

Every variable and secret starts with `PITCREW_`, and the next segment says what it
configures: `PITCREW_LLM_API_*` the model provider, `PITCREW_ACCEPTANCE_*` the
acceptance test, and anything with neither segment every agent. Two names mean "base
URL" and two mean "credentials", so a repository running only the diff reviews can see
from a name that half the table does not concern it. See
[ADR 1](docs/adr/0001-the-name.md).

### Migrating from the private bundle this grew out of

The invisible markers under this package's comments were renamed from
`opencode-review-summary` / `opencode-review-finding` to `pitcrew:summary` /
`pitcrew:finding`. They are functional - a run recognises its own earlier comments by
them - so **all three old forms are still recognised**, and an upgrade mid-pull-request
neither reposts standing findings nor loses them. The shim is covered by tests and there
is no plan to remove it.

Version `1.0.0` rather than `0.1.0`: the interface is the one that had been running in a
private repository for weeks, and `@v1` is what the documentation references.

[Unreleased]: https://github.com/deyai-labs/pr-pitcrew/compare/v1.5.3...HEAD
[1.5.3]: https://github.com/deyai-labs/pr-pitcrew/compare/v1.5.2...v1.5.3
[1.5.2]: https://github.com/deyai-labs/pr-pitcrew/compare/v1.5.1...v1.5.2
[1.5.1]: https://github.com/deyai-labs/pr-pitcrew/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/deyai-labs/pr-pitcrew/compare/v1.4.1...v1.5.0
[1.4.1]: https://github.com/deyai-labs/pr-pitcrew/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/deyai-labs/pr-pitcrew/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/deyai-labs/pr-pitcrew/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/deyai-labs/pr-pitcrew/compare/v1.2.2...v1.3.0
[1.2.2]: https://github.com/deyai-labs/pr-pitcrew/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/deyai-labs/pr-pitcrew/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/deyai-labs/pr-pitcrew/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/deyai-labs/pr-pitcrew/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/deyai-labs/pr-pitcrew/releases/tag/v1.0.0
