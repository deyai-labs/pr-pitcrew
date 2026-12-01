import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { isRefusal, transcript, usageLine } from './publish-transcript.mjs';

/** An assistant message as `opencode export` writes it, with one step per model call. */
const assistant = (tokens, steps = 1, cost = 0) => ({
  info: { role: 'assistant', agent: 'bug-review', providerID: 'llm', modelID: 'm', cost, tokens, time: { created: 1000 } },
  parts: Array.from({ length: steps }, () => ({ type: 'step-finish' })),
});

describe('the token use of a run', () => {
  const session = {
    messages: [
      { info: { role: 'user', time: { created: 900 } }, parts: [{ type: 'text', text: 'Review this.' }] },
      assistant({ input: 1000, output: 50, reasoning: 20, cache: { read: 0, write: 4000 } }, 2),
      assistant({ input: 300, output: 70, reasoning: 0, cache: { read: 5000, write: 0 } }, 1, 0.0123),
    ],
  };

  it('adds the cached input and the reasoning back into the totals', () => {
    // OpenCode stores the uncached input and the output without reasoning.
    // Totals without them make a run with a warm cache look ten times cheaper.
    assert.equal(
      usageLine(transcript(session).stats),
      'Token use: 3 model calls, input 10300 (uncached 1300, cache read 5000, cache write 4000), output 140 (reasoning 20), cost $0.0123',
    );
  });

  it('leaves out a cost the endpoint did not publish', () => {
    const line = usageLine(transcript({ messages: [assistant({ input: 10, output: 5 })] }).stats);
    assert.equal(line, 'Token use: 1 model call, input 10 (uncached 10, cache read 0, cache write 0), output 5 (reasoning 0)');
  });

  it('reads an export with no numbers as zero, not as NaN', () => {
    assert.equal(
      usageLine(transcript({ messages: [{ info: { role: 'assistant' }, parts: [] }] }).stats),
      'Token use: 0 model calls, input 0 (uncached 0, cache read 0, cache write 0), output 0 (reasoning 0)',
    );
  });
});

describe('a refused tool call in the transcript', () => {
  it('is told apart from a tool that broke', () => {
    // The reader's first question about a red line is which of the two it is.
    for (const message of [
      'The user rejected this tool call',
      'permission denied',
      'This command is not allowed by the current permissions',
      'bash is not permitted for this agent',
      'denied by the permission profile',
    ]) {
      assert.equal(isRefusal(message), true, message);
    }
  });

  it('leaves an ordinary failure alone', () => {
    for (const message of [
      'connect ECONNREFUSED 127.0.0.1:4000',
      'The connection was refused by the server',
      'ENOENT: no such file or directory',
      'Timed out after 30000ms',
      '',
      undefined,
    ]) {
      assert.equal(isRefusal(message), false, String(message));
    }
  });
});
