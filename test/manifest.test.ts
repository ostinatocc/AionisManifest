import assert from "node:assert/strict";
import { cp, copyFile, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  compileAionisDoc,
  compileAionisManifest,
  runAionisManifest,
  validateAionisManifestRegistry,
} from "../src/index.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const OFFICIAL_NPM_FIXTURE_MODULES = [
  ["research-claims", "manifest-module-research-claims"],
  ["copy-summary", "manifest-module-copy-summary"],
  ["json-transform", "manifest-module-json-transform"],
] as const;

async function fixture(name: string): Promise<string> {
  return readFile(path.join(root, "fixtures", name), "utf8");
}

test("@manifest metadata compiles into an execution plan", async () => {
  const result = compileAionisManifest(await fixture("valid-minimal.aionis.md"));

  assert.equal(result.diagnostics.some((diagnostic) => diagnostic.severity === "error"), false);
  assert.equal(result.ir.doc?.id, "demo-001");
  assert.equal(result.plan.plan_version, "execution_plan_v1");
  assert.equal(result.plan.executions.length, 1);
});

test("legacy @doc metadata remains a migration alias", () => {
  const result = compileAionisDoc(`
@doc {
  id: "legacy-doc"
  version: "1.0"
}

@execute {
  module: "demo.hello.v1"
  input: { objective: "legacy alias" }
  output_ref: "out.message"
}
`);

  assert.equal(result.diagnostics.some((diagnostic) => diagnostic.severity === "error"), false);
  assert.equal(result.ir.doc?.id, "legacy-doc");
  assert.equal(result.plan.expected_outputs[0], "out.message");
});

test("standalone file registry executes a manifest workflow", async () => {
  const result = await runAionisManifest({
    inputPath: "fixtures/standalone-runner.aionis.md",
    registryPath: "fixtures/standalone-module-registry.json",
    cwd: root,
  });

  assert.equal(result.execution_result_version, "aionis_manifest_execution_result_v1");
  assert.equal(result.runtime_id, "standalone_file_registry_v1");
  assert.equal(result.status, "success");
  assert.equal(typeof result.outputs["out.summary"], "object");
});

test("npm-style registry resolves bundled fixture modules", async () => {
  const npmFixtureRoot = await mkdtemp(path.join(os.tmpdir(), "aionis-manifest-npm-fixture-"));
  const registryPath = path.join(npmFixtureRoot, "npm-installed-module-registry.json");
  const packageScopeRoot = path.join(npmFixtureRoot, "node_modules", "@aionis");
  try {
    await mkdir(packageScopeRoot, { recursive: true });
    await Promise.all(OFFICIAL_NPM_FIXTURE_MODULES.map(([sourceDirectory, packageDirectory]) => cp(
      path.join(root, "official-modules", sourceDirectory),
      path.join(packageScopeRoot, packageDirectory),
      { recursive: true },
    )));
    await copyFile(
      path.join(root, "fixtures", "npm-installed-module-registry.json"),
      registryPath,
    );

    const registry = await validateAionisManifestRegistry({ registryPath });

    assert.equal(registry.runtime_id, "standalone_npm_registry_v1");
    assert.equal(registry.module_count, 3);

    const result = await runAionisManifest({
      inputPath: path.join(root, "fixtures", "standalone-runner.aionis.md"),
      registryPath,
      cwd: root,
    });

    assert.equal(result.status, "success");
    assert.ok("out.summary" in result.outputs);
  } finally {
    await rm(npmFixtureRoot, { recursive: true, force: true });
  }
});
