import { readFile } from "node:fs/promises";
import path from "node:path";

import { compileAionisManifest } from "./compile.js";
import { validateCompileEnvelope, ExecutionPlanSchema } from "./contracts.js";
import { executeExecutionPlan } from "./execute.js";
import type { AionisManifestRunInputKind, ExecutionResultV1 } from "./execute/types.js";
import { createModuleRegistryRuntimeFromFile } from "./registry/loadModuleRegistry.js";

export class AionisManifestRunError extends Error {}

function resolvePath(cwd: string | undefined, targetPath: string): string {
  return path.resolve(cwd ?? process.cwd(), targetPath);
}

async function loadJsonFile(resolvedPath: string): Promise<unknown> {
  return JSON.parse(await readFile(resolvedPath, "utf8"));
}

function resolveInputKind(inputKind?: AionisManifestRunInputKind): AionisManifestRunInputKind {
  return inputKind ?? "source";
}

export async function runAionisManifest(args: {
  inputPath: string;
  inputKind?: AionisManifestRunInputKind;
  registryPath: string;
  cwd?: string;
}): Promise<ExecutionResultV1> {
  const inputKind = resolveInputKind(args.inputKind);
  const resolvedInputPath = resolvePath(args.cwd, args.inputPath);
  const resolvedRegistryPath = resolvePath(args.cwd, args.registryPath);
  const runtime = await createModuleRegistryRuntimeFromFile({
    registryPath: resolvedRegistryPath,
  });

  switch (inputKind) {
    case "source": {
      const source = await readFile(resolvedInputPath, "utf8");
      const result = compileAionisManifest(source);
      return executeExecutionPlan(result.plan, { runtime });
    }
    case "compile-envelope": {
      const envelope = validateCompileEnvelope(await loadJsonFile(resolvedInputPath));
      if (!envelope.artifacts.plan) {
        throw new AionisManifestRunError(
          `Compile envelope '${resolvedInputPath}' does not contain a plan artifact. Re-run compile-aionis-manifest with --emit all or --emit plan.`,
        );
      }
      return executeExecutionPlan(envelope.artifacts.plan, { runtime });
    }
    case "plan": {
      const plan = ExecutionPlanSchema.parse(await loadJsonFile(resolvedInputPath));
      return executeExecutionPlan(plan, { runtime });
    }
  }
}
