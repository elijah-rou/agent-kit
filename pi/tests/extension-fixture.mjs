import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { after } from "node:test";

// options.bashRuntime replaces Pi's bash runtime module for project-validate, for tests that need no pinned runtime.
export async function loadModule(name, options = {}) {
  const root = mkdtempSync(join(tmpdir(), "pi-extension-test-"));
  after(() => rmSync(root, { recursive: true, force: true }));
  const bashRuntime = name === "project-validate"
    ? options.bashRuntime ?? (process.env.PI_BASH_OPERATIONS_TEST_RUNTIME_PATH
      ? pathToFileURL(process.env.PI_BASH_OPERATIONS_TEST_RUNTIME_PATH).href
      : import.meta.resolve("@earendil-works/pi-coding-agent"))
    : undefined;
  const source = readFileSync(new URL(`../extensions/${name}.ts`, import.meta.url), "utf8")
    .replace("../lib/verification-receipt.ts", "./verification-receipt.ts")
    .replace('import { createLocalBashOperations } from "@earendil-works/pi-coding-agent"', `import { createLocalBashOperations } from ${JSON.stringify(bashRuntime)}`)
    .replace(/import \{ Type \} from "typebox";/, "const Type = { Object: () => ({}), Optional: x => x, Array: () => ({}), String: () => ({}), Number: () => ({}), Integer: () => ({}), Union: () => ({}), Literal: () => ({}), Boolean: () => ({}) };");
  writeFileSync(join(root, `${name}.ts`), source);
  writeFileSync(join(root, "verification-receipt.ts"), readFileSync(new URL("../lib/verification-receipt.ts", import.meta.url)));
  return import(join(root, `${name}.ts`));
}

export async function loadExtension(name, options = {}) {
  const { default: register } = await loadModule(name, options);
  return function createTools(api = {}) {
    const tools = new Map();
    register({ on() {}, ...api, registerTool(tool) { tools.set(tool.name, tool); } });
    return tools;
  };
}
