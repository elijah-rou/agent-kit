import { expect, test } from "bun:test";
import { registerNotifications } from "../extensions/notify.ts";

function fixture(mode) {
  const handlers = new Map();
  const calls = [];
  registerNotifications({ on: (name, handler) => handlers.set(name, handler) }, (...args) => calls.push(args));
  const emit = name => handlers.get(name)({ messages: ["private"] }, { mode, hasUI: true });
  return { calls, emit };
}

test("notify once after a settled interactive turn without passing conversation content", () => {
  const { calls, emit } = fixture("tui");
  emit("agent_end");
  expect(calls).toEqual([]);
  emit("agent_settled");
  emit("agent_settled");
  expect(calls).toEqual([[]]);
});

test("ignore stale completions and non-interactive turns", () => {
  for (const mode of ["rpc", "json", "print", "tui"]) {
    const { calls, emit } = fixture(mode);
    emit("agent_end");
    if (mode === "tui") emit("agent_start");
    emit("agent_settled");
    emit("agent_end");
    emit("session_shutdown");
    emit("agent_settled");
    expect(calls).toEqual([]);
  }
});
