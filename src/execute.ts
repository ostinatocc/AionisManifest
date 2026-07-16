import { validateCompileEnvelope, ExecutionPlanSchema } from "./contracts.js";
import { compileAionisManifest, type CompileResult } from "./compile.js";
import { LocalExecutionRuntime } from "./execute/localRuntime.js";
import type { ExecuteAionisManifestOptions, ExecutionResultV1, ExecutionRuntime } from "./execute/types.js";
import type { ExecutionGraph } from "./graph/types.js";
import type { AionisManifestIR } from "./ir/types.js";
import { buildExecutionPlanV1 } from "./plan/buildExecutionPlan.js";
import type { ExecutionPlanV1 } from "./plan/types.js";

export class AionisManifestExecutionError extends Error {}

function resolveRuntime(options?: ExecuteAionisManifestOptions): ExecutionRuntime {
  return options?.runtime ?? new LocalExecutionRuntime();
}

function planFromCompileResult(result: CompileResult): ExecutionPlanV1 {
  return result.plan;
}

function asExecutionPlan(value: unknown): ExecutionPlanV1 {
  return value as ExecutionPlanV1;
}

function asAionisManifestIr(value: unknown): AionisManifestIR {
  return value as AionisManifestIR;
}

function asExecutionGraph(value: unknown): ExecutionGraph | null {
  return (value as ExecutionGraph | null | undefined) ?? null;
}

function planFromEnvelope(value: unknown): ExecutionPlanV1 {
  const envelope = validateCompileEnvelope(value);
  if (envelope.artifacts.plan) return asExecutionPlan(envelope.artifacts.plan);
  if (!envelope.artifacts.ir) {
    throw new AionisManifestExecutionError(
      `Execution requires a plan or IR artifact. Re-run compile-aionis-manifest with --emit all, --emit ir, or --emit plan; current selected_artifact is '${envelope.selected_artifact}'.`,
    );
  }

  return buildExecutionPlanV1({
    ir: asAionisManifestIr(envelope.artifacts.ir),
    graph: asExecutionGraph(envelope.artifacts.graph),
    diagnostics: envelope.diagnostics,
  });
}

export function compileAndExecuteAionisManifest(
  source: string,
  options: ExecuteAionisManifestOptions = {},
): Promise<ExecutionResultV1> {
  const result = compileAionisManifest(source);
  return executeExecutionPlan(planFromCompileResult(result), options);
}

export function executeCompileEnvelope(
  value: unknown,
  options: ExecuteAionisManifestOptions = {},
): Promise<ExecutionResultV1> {
  return executeExecutionPlan(planFromEnvelope(value), options);
}

export function executeExecutionPlan(
  value: unknown,
  options: ExecuteAionisManifestOptions = {},
): Promise<ExecutionResultV1> {
  const plan = asExecutionPlan(ExecutionPlanSchema.parse(value));
  const runtime = resolveRuntime(options);
  return runtime.execute(plan);
}
