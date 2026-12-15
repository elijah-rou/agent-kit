import assert from "node:assert/strict";
import test from "node:test";
import register from "../extensions/git-interceptor.ts";

let handle;
register({ on(name, callback) { if (name === "tool_call") handle = callback; } });
const run = command => handle({ toolName: "bash", input: { command } });

test("Pi blocks skipped hooks, overrides and unattended editor prompts", () => {
  for (const command of ["git commit -n", "git commit", "SKIP=x git commit -m x", "git -c core.hooksPath=/dev/null push", "git push --no-verify", "/usr/bin/git am -n"]) {
    assert.equal(run(command)?.block, true, command);
  }
  for (const command of ["git status", "git commit -m x", "git commit --no-edit", "git merge-base a b", "git push", "gh pr checks 3"]) {
    assert.equal(run(command), undefined, command);
  }
  assert.equal(handle({toolName: "read", input: { command: "git commit -n" }}), undefined);
  assert.equal(handle({toolName: "bash", get input() { throw new Error("unreadable"); }}).block, true);
});
