# Jev conversation context

- **Status:** proposed 2026-10-14, waiting on the user's review of the shape. Nothing is built.
- **Reader:** the user reviewing the shape, then whoever implements it.
- **Door:** which text leaves the machine. ADR 0002 decision 1 says "Nothing else is sent: not the working directory, the repository name, earlier turns, or files." This design sends earlier turns, so it amends that decision. The request shape, the record format, the budgets, and the transcript parsing are reversible.

## Problem

Jev sees only the prompt being routed. On this machine 98 of 549 typed Claude Code prompts (18%) have fewer than 6 words and are withheld as `not-a-task`. Longer follow-ups ("ok, do the same for the reader") are sent without what they refer to. That is why the door note fired on nearly every reversible follow-up and went back to shadow (ADR 0002, Consequences). On 2026-10-14 the user chose to also send the user's last few typed prompts in the session and the agent's last reply text. Tool calls, tool output, thinking, hook-injected text, task notifications, and attachments are never sent. Scope: the Claude Code hook. Pi is out of scope by the user's decision; Codex and the manual CLI stay prompt-only.

## Usage

Nothing changes for the user. On a follow-up such as "b I think", Jev receives:

```json
{ "task": "b I think",
  "context": { "earlierUserMessages": ["Plan how the ledger moves from JSON files to SQLite"],
               "lastAgentReply": "Two options. (a) Stop writers, convert, restart ... (b) Dual-write for a week ... Which do you want?" } }
```

With no surviving context the state is `{ "task": ... }`, byte for byte today's request, and a prompt under 6 words is still withheld.

The Claude hook in `cli.ts` hands `routeTask` a reader; `routeTask` decides whether it runs:

```ts
const deps = routeDeps(process.env);
if (runtime === "claude" && event.transcriptPath) deps.recall = () => readEarlier(event.transcriptPath, { prompt: event.prompt, cwd: event.cwd });
const { note, record } = await routeTask(input, deps);
```

Inside `routeTask`:

```ts
const first = screen(text, where);                                    // prompt only, as today
const recalled = mayRecall(first, policy, mode) ? deps.recall?.() : undefined;
const screened = recalled ? screen(text, where, recalled) : first;    // pure; drops failing parts
const outcome = await deps.classify(screened.state, signal);
const delivery = applyModes(decision.advised, policy, mode, { model: answers.model, shape: shapeOf(screened.state) });
```

## Shape

```ts
// route.ts
export type JevContext = { earlierUserMessages: [Sendable, ...Sendable[]]; lastAgentReply?: Sendable }
                       | { earlierUserMessages?: [Sendable, ...Sendable[]]; lastAgentReply: Sendable }; // never empty
export type JevState = { task: Sendable } | { task: Sendable; context: JevContext };
export type StateShape = "task" | "with-context";
export type Classify = (state: JevState, signal: AbortSignal) => Promise<ClassifyOutcome>;
export type ContextPolicy = "off" | "prompts" | "prompts-and-reply";
export type Policy = { id: "task-route"; version: 2; deadlineMs: number; context: ContextPolicy; notes: Record<NoteId, NotePolicy> };
export type Calibration = { /* as today */ state?: "with-context" };   // absent = measured on { task }
export function applyModes(advised: Route, policy: Policy, session: Session, answered: { model: string; shape: StateShape }): Delivery;

// transcript.ts (new; the only module that knows Claude Code's JSONL)
export type Recalled = { kind: "read"; prompts: string[]; reply?: string } | { kind: "none"; why: "no-transcript" | "unreadable" | "nothing-found" };
export function readEarlier(path: string, current: { prompt: string; cwd: string }): Recalled;   // never throws, never writes

// egress.ts (still the only place a Sendable or JevState is made)
export function screen(prompt: string, where: { origin: Origin; optedOut: boolean }, recalled?: Recalled): Screened;
export type Screened = { kind: "send"; state: JevState; context: ContextRecord } | { kind: "withhold"; reason: Withheld; context: ContextRecord };

// route-task.ts: RouteRecord v2 gains a required, text-free field
export type ContextRecord =
	| { kind: "none"; why: "unsupported" | "off" | "skipped" | "no-transcript" | "unreadable" | "nothing-found" | "all-dropped" }
	| { kind: "sent"; prompts: number; promptChars: number; promptsDropped: number; reply: "sent" | "none" | "dropped"; replyChars: number; cut: boolean; digest: string };
```

### Reading the transcript

- One `fstat`, then one positioned read of the last 8 MiB, parsed newest first. A partial first or last line is skipped. Measured on a 94 MiB local transcript: 12 ms.
- The scan stops after 3 typed prompts, at the window's start, or at the first user or assistant entry whose `cwd` is in another checkout root: the opt-out was checked only for the current checkout.
- **Typed prompt**, an allowlist built from observed entry shapes: `type: "user"`, not `isMeta`, `isSidechain`, `isCompactSummary`, or `isVisibleInTranscriptOnly`; `origin.kind` absent or `human`; `promptSource` absent, `typed`, or `sdk`; content a string or only text and image blocks (text kept); and not runtime text: starting with `<` or `[`, or `promptOrigin` says system. Anything unrecognized is not a prompt, so a format change can only send less.
- **Reply**: the run of assistant `text` blocks that ends the newest turn, excluding `thinking`, `tool_use`, and synthetic or API-error entries. A turn that ended in a tool call or an interrupt has no reply. An older reply is never borrowed.
- The newest typed prompt is skipped once if it equals the current prompt, so the order in which Claude Code writes the transcript and runs the hook does not matter.
- File order, not the `parentUuid` chain: after a rewind, prompts from the abandoned branch can appear. They are the user's own words, so this costs quality, not disclosure.

### Screening

| Part | Dropped when | Then |
| --- | --- | --- |
| current prompt | origin not user, opted out, over 4000 chars, credential shape | withhold the whole request, as today; the transcript is not read |
| earlier prompt | credential shape, runtime text, over 4000 chars | drop that prompt; keep the newest prompts that fit 4000 chars in total, never cut one |
| reply | credential shape anywhere in the raw text, code included | drop the reply |
| reply | empty after stripping fenced code and inline code over 60 chars | drop the reply |

A kept reply has home paths redacted, is cut to its first 800 and last 1200 characters at whitespace, and is screened again after the cut. Home paths are redacted in every part. The largest state is about 10,000 characters, about 3k tokens, well inside TypeSafe's 32k-token default.

### Calibration and policy

- `QUESTIONS` stays word for word, so its digests do not change and route-eval can compare the two shapes question by question.
- `applyModes` drops any note whose calibration names another shape to shadow with fallback `state-drift`, the door included: over-firing on input it was not calibrated on is what sent the door to shadow. All notes are shadow today, so nothing delivered changes.
- `POLICY.context` is the one switch: `"off"` restores today's requests with a one-line commit, and `"prompts"` drops the reply alone if it leaks. `AGENTIC_ROUTE=shadow` and `off` behave as today; `off` also stops reading the transcript.

### Records

`RouteRecord.v` becomes 2 with the required `context` field. `kind: "sent"` exists exactly when the request carried context, so route-report and route-eval split the two shapes from one field. `digest` is 16 hex of the sent context, so a later `route-harvest` can rebuild the state from the transcript and keep it only when the digest matches. The new fields add under 200 bytes; the worst-case record test covers them under `RECORD_MAX_BYTES`. Pi, Codex, and the CLI record `{ kind: "none", why: "unsupported" }`.

### Module map

| Path | Change |
| --- | --- |
| `agentic/tools/jev/transcript.ts`, `transcript.test.ts` | new: `readEarlier`, the typed and reply rules, fixtures for every observed entry shape |
| `agentic/tools/jev/egress.ts` | `screen` takes `recalled?` and mints `JevState`; reply stripping and cutting; `httpClassifier` posts `JevState` |
| `agentic/tools/jev/route.ts` | `JevState`, `StateShape`, `Policy.context`, `Calibration.state?`, `applyModes` with shape, policy version 2 |
| `agentic/tools/jev/route-task.ts` | `deps.recall`, the two-step screen, record v2 |
| `agentic/tools/jev/cli.ts` | reads `transcript_path`; only the Claude hook passes `recall` |
| `pi/` | unchanged; compiles against `Classify` over `JevState` |
| `docs/adr/0002-task-routing.md`, `docs/design/jev-task-routing.md` | decision 1 amended; what leaves the machine, records, failure table |

## Synthesis decision

Two candidates were sketched independently and converged on the same shape: read the Claude transcript's tail behind a lazy reader, screen each part in `egress.ts`, keep the questions word for word, bind calibration to the state shape, and record context as counts. The base is candidate B, for its smaller budgets (4000 characters of earlier prompts in total rather than 4000 each), its checkout-root boundary rather than exact `cwd` equality, its reply rule (the text that ends the turn), and its never-empty `context` type. From candidate A: the reader is called by `routeTask` and `screen` stays pure, the policy version moves to 2, and inline code over 60 characters is stripped. Neither had a single off switch; `Policy.context` adds it. A's `parentUuid` walk was rejected for B's file order: it handles rewinds, but resolving line identity inside the window costs more than sending a retracted prompt of the user's own.

## Tradeoffs accepted

- We accept that agent prose from private repositories reaches TypeSafe, bounded to 2000 characters with code stripped, in exchange for classifying follow-ups. Prose that paraphrases a secret, or quotes output without a fence, gets through, as it would in a typed prompt today. In the local sample the credential screen dropped 4 of 429 replies and 12 of 1361 earlier prompts.
- We accept dropping a failing part over withholding the whole request, in exchange for routing that does not go silent for several turns after one credential-shaped string. Each drop is counted in the record.
- We accept losing the middle of long replies (194 of 429 are over 2000 characters), in exchange for keeping replies at all; under these instructions a reply opens with "Needs you" and ends with its question.
- We accept thinner context after a checkout change or past the 8 MiB window (the window cut 13 of 549 local prompts short), in exchange for never sending text typed under another repository's opt-out.

## Alternatives considered

- **A context file the hooks keep** (the prompt hook saves prompts, a `Stop` hook saves replies): no transcript parsing, but a second on-disk store of conversation text beside a text-free ledger, a second writer, and divergence from the transcript on rewind and compaction.
- **Context only for prompts under 6 words**: less disclosure, but longer follow-ups are just as context-bound, and route-eval's population would split by length. It stays the fallback if the user wants less disclosure.
- **New question wording that mentions the conversation**: it may classify better, but it changes the digests together with the state, so route-eval could not tell which change moved the numbers.

## Open questions

1. **ADR.** Amend ADR 0002 decision 1 in place, since it is the same policy widened, or write ADR 0003. Recommendation and default: amend 0002, recording the budgets above and `Policy.context` as the reversal lever.
2. **Probe before switching on.** How Jev reads the new state (key names, task first, unchanged question wording) is unmeasured. Recommendation and default: ship with `Policy.context: "off"`, probe the labeled 2026-10-07 tasks with empty and synthetic follow-up contexts, and switch to `"prompts-and-reply"` in a separate commit only if prompt-only answers do not move.

## Related finding

`SYSTEM_PROMPTS` in `agentic/tools/jev/egress.ts:127` does not recognize prompts T3 sends itself, such as `[t3-automation upkeep v1] ...`; one appears in a local transcript as a typed prompt, so today it is routed as the user's. The typed-prompt rule above excludes it from context, but the current prompt is a separate fix.

## First implementation step

Build `transcript.ts` and its fixture tests, which changes no live behavior, then run it read-only over the local transcripts printing only counts, and check them against the numbers above.
