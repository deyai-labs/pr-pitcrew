/**
 * How long a call into the OpenCode CLI may take before the harness kills it.
 *
 * The agent itself runs under `timeout` in the action. The calls after it did
 * not: the recovery turns (`run --continue`) and the reads (`session list`,
 * `export`) ran until the job's timeout, and a runtime that hangs took the
 * report, the artifact and the comment with it. On a self-hosted runner it also
 * kept the machine busy after GitHub had given up on the job.
 *
 * SIGKILL, not SIGTERM: a runtime whose main thread is busy never runs its
 * signal handler, and `execFileSync` waits for the child to exit.
 */

/** A read starts the runtime, but it does not think. Two minutes is generous. */
export const READ_TIMEOUT_MS = 2 * 60 * 1000;

const DEFAULT_TURN_SECONDS = 120;

/**
 * One recovery turn: a model call and a tool call. The agent's deadline leaves
 * five minutes for everything after it, and there can be two such turns.
 * PITCREW_TURN_TIMEOUT (seconds) overrides it.
 */
export function turnTimeoutMs(env = process.env) {
  const seconds = Number.parseInt(env.PITCREW_TURN_TIMEOUT ?? '', 10);
  return (Number.isFinite(seconds) && seconds > 0 ? seconds : DEFAULT_TURN_SECONDS) * 1000;
}

/** Options for `execFileSync` that end a call which does not end by itself. */
export function killAfter(ms) {
  return { timeout: ms, killSignal: 'SIGKILL' };
}
