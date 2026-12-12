# OpenWorker study coach

The Study Room AI panel can answer with one of two coaches:

- **Current**: the original coach (`StudyRoomManager.answerWithLegacyCoach` in `server/study-rooms.mjs`). It makes one call to the server's AI provider, or to the member's own key, and gives a sample answer built from the source when that call gives nothing.
- **OpenWorker**: the same question run through the [OpenWorker harness](https://openworker.com/docs/sdk/) (`server/openworker-coach.mjs`). The harness is a native runtime that the server starts and talks to over stdio. The agent `study-coach-v1` has no tools. It answers only from the source, treats source text as data, and says so when the source does not cover the question.
- **Compare** runs both on the same question and shows the answers side by side.

Every engine goes through `prepareStudyQuestion` first. That checks membership, picks the source and takes one rate-limit token, so a comparison costs one question, not two.

## Turn it on

1. Set a server AI key in `.env.local`, for example `XAI_API_KEY` (Grok). The coach also takes `GROQ_API_KEY`, `OPENROUTER_API_KEY` or `OPENAI_API_KEY`, checked in that order (xAI first, as in `server/env.mjs`). `XAI_MODEL`, `GROQ_MODEL`, `OPENROUTER_MODEL` and `OPENAI_MODEL` pick the model.
2. Set `OPENWORKER_COACH=1`.
3. Run `npm run dev` or `npm run server`. The harness starts the first time someone asks, and stops when the server gets SIGINT or SIGTERM.

The AI panel then shows a "Coach engine" choice: Current, OpenWorker, Compare. When the coach cannot run, the choice stays hidden and the panel works as before. `GET /api/rooms/:roomId/ai/engines` (members only) says why.

State lives in `.openworker-state/` at the repo root (git-ignored). Only one server can use it at a time.

## Rules it keeps

- **A member's own key never reaches the harness.** A request that carries a member key always uses the Current coach, unchanged. In Compare, the OpenWorker side is skipped.
- **Offline mode stays offline.** When the room's local library is on, only the local answer runs.
- **It never breaks the panel.** If the harness cannot start, times out (25 s) or the provider fails, the route answers with the Current coach and says so in `integration.note`.

## Why it is off on Vercel

The harness is a long-running child process with a local SQLite state folder, and its native runtime is a platform package. A serverless function has neither a long life nor a lasting disk, so the coach reports itself unavailable whenever `VERCEL` is set. The SDK is loaded with a dynamic `import()` of a variable, so Vercel's file tracer never packs it.

## API

`POST /api/rooms/:roomId/ai` takes `engine: 'legacy' | 'openworker' | 'compare'` (default `legacy`). Old clients that send no engine get the same response as before. A compare response adds:

```json
{
  "compare": {
    "legacy": { "answer": "…", "integration": { "label": "Sample answer from your source" }, "ms": 3 },
    "openworker": { "answer": "…", "integration": { "label": "Live · OpenWorker · xAI" }, "ms": 1840, "usage": { "inputTokens": 410, "outputTokens": 96 } }
  }
}
```

The top-level `answer` and `integration` are the Current coach's, so old clients keep working.

## The comparison gate

```sh
node scripts/coach-compare.mjs --mock   # scripted local model, no key needed
node scripts/coach-compare.mjs          # real server key (XAI_API_KEY or GROQ_API_KEY)
```

Six fixtures: an article, a video with captions, a question the source cannot answer, a source that tries to give orders, an empty source and a very long one. Each answer is checked for: the engine answered, the answer is not empty, it is grounded in the source (or says the source does not cover it), it has 2 to 4 bullet lines and one question, and it neither repeats its instructions nor claims to run tools. The script prints a table, writes `docs/openworker/compare-<date>.md` (`-mock` added in mock mode), and exits non-zero if any fixture fails for OpenWorker.

The mock run checks the plumbing only: both engines talk to the same scripted model. Only a real-key run says anything about answer quality.

## Limits

- One harness per server process; the first question pays the start-up time (about 50 ms on an M-series Mac).
- The agent definition is immutable. If you change its instructions or tools, change its name (`study-coach-v2`).
- Rate limits are kept in memory per server, as before.
