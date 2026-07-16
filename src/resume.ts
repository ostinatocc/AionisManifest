import { randomUUID } from "node:crypto";

import { z } from "zod";

import {
  RecoverInputKindSchema,
  RecoverResultSchema,
  recoverAionisManifestSource,
  recoverHandoffStoreRequest,
  recoverPublishedAionisManifest,
  recoverRuntimeHandoff,
  type AionisManifestRecoverResult,
} from "./recover.js";

export const AIONIS_MANIFEST_RESUME_RESULT_VERSION = "aionis_manifest_resume_result_v2" as const;

export const AIONIS_MANIFEST_RESUME_PRODUCT_PATHS = {
  guide: "/v1/guide",
  feedback: "/v1/feedback",
} as const;

export const ResumeInputKindSchema = z.enum([
  ...RecoverInputKindSchema.options,
  "recover-result",
]);
export type ResumeInputKind = z.infer<typeof ResumeInputKindSchema>;

const LowercaseSha256Schema = z.string().regex(/^[a-f0-9]{64}$/);

export const ProductToolSelectionReceiptSchema = z.object({
  contract_version: z.literal("aionis_tool_selection_receipt_v1"),
  decision_id: z.string().min(1),
  decision_uri: z.string().min(1),
  run_id: z.string().min(1),
  selected_tool: z.string().min(1).nullable(),
  candidates: z.array(z.string().min(1)).min(1),
  policy_sha256: LowercaseSha256Schema,
  context_sha256: LowercaseSha256Schema.optional(),
  rule_evaluation_sha256: LowercaseSha256Schema.optional(),
  source_rule_ids: z.array(z.string().min(1)),
  created_at: z.string().min(1),
}).strict();
export type ProductToolSelectionReceipt = z.infer<typeof ProductToolSelectionReceiptSchema>;

export const ProductGuideResumeRequestSchema = z.object({
  tenant_id: z.string().min(1).optional(),
  scope: z.string().min(1).optional(),
  query_text: z.string().min(1),
  mode: z.literal("full_power").default("full_power"),
  run_id: z.string().min(1),
  context: z.record(z.unknown()),
  execution_state_v1: z.record(z.unknown()).optional(),
  execution_packet_v1: z.record(z.unknown()).optional(),
  tool_candidates: z.array(z.string().min(1)).min(1),
  tool_strict: z.boolean().default(true),
  include_shadow: z.boolean().default(false),
  rules_limit: z.number().int().positive().max(200).default(50),
  include_packets: z.literal(true).default(true),
}).strict();
export type ProductGuideResumeRequest = z.infer<typeof ProductGuideResumeRequestSchema>;

export const ProductGuideResumePayloadSchema = z.object({
  contract_version: z.literal("aionis_guide_result_v1"),
  tenant_id: z.string().min(1),
  scope: z.string().min(1),
  consumer_agent_id: z.string().min(1).optional(),
  guide_trace_id: z.string().min(1),
  agent_context: z.record(z.unknown()),
  tool_selection: ProductToolSelectionReceiptSchema.optional(),
  memory_packet: z.record(z.unknown()).nullable().optional(),
  guide_packet: z.record(z.unknown()).nullable().optional(),
  source_map: z.record(z.unknown()),
}).passthrough();
export type ProductGuideResumePayload = z.infer<typeof ProductGuideResumePayloadSchema>;

export const ProductToolFeedbackResumeRequestSchema = z.object({
  feedback_kind: z.literal("tool_selection"),
  tenant_id: z.string().min(1),
  scope: z.string().min(1),
  actor: z.string().min(1).optional(),
  guide_trace_id: z.string().min(1),
  decision_id: z.string().min(1),
  run_id: z.string().min(1),
  selected_tool: z.string().min(1),
  candidates: z.array(z.string().min(1)).min(1),
  outcome: z.enum(["positive", "negative", "neutral"]),
  context: z.record(z.unknown()),
  include_shadow: z.boolean().default(false),
  rules_limit: z.number().int().positive().max(200).default(50),
  target: z.enum(["tool", "all"]).default("tool"),
  note: z.string().min(1).optional(),
  input_text: z.string().min(1),
}).strict();
export type ProductToolFeedbackResumeRequest = z.infer<typeof ProductToolFeedbackResumeRequestSchema>;

export const ProductToolFeedbackResumePayloadSchema = z.object({
  contract_version: z.literal("aionis_feedback_result_v1"),
  tenant_id: z.string().min(1),
  scope: z.string().min(1),
  product_action: z.literal("feedback"),
  feedback_kind: z.literal("tool_selection"),
  tool_selection: ProductToolSelectionReceiptSchema,
  feedback_result: z.object({
    updated_rules: z.number().int().nonnegative(),
    decision_id: z.string().min(1),
  }).passthrough(),
  run_lifecycle: z.object({
    run_id: z.string().min(1),
    lifecycle: z.object({
      status: z.string().min(1),
    }).passthrough(),
  }).passthrough(),
  source_map: z.record(z.unknown()),
}).passthrough();
export type ProductToolFeedbackResumePayload = z.infer<typeof ProductToolFeedbackResumePayloadSchema>;

export const ResumeSummarySchema = z.object({
  selected_tool: z.string().nullable(),
  decision_id: z.string().nullable(),
  run_id: z.string().min(1),
  resume_state: z.enum(["inspection_only", "feedback_applied", "lifecycle_advanced"]),
  feedback_written: z.boolean(),
  feedback_outcome: z.enum(["positive", "negative", "neutral"]).nullable(),
  pre_feedback_run_status: z.string().nullable(),
  post_feedback_run_status: z.string().nullable(),
  lifecycle_transition: z.string().nullable(),
  lifecycle_advanced: z.boolean(),
  feedback_updated_rules: z.number().int().nonnegative().nullable(),
});
export type ResumeSummary = z.infer<typeof ResumeSummarySchema>;

export const ResumeResultSchema = z.object({
  resume_result_version: z.literal(AIONIS_MANIFEST_RESUME_RESULT_VERSION),
  resumed_at: z.string().min(1),
  base_url: z.string().min(1),
  input_kind: ResumeInputKindSchema,
  source_doc_id: z.string().min(1).nullable(),
  source_doc_version: z.string().min(1).nullable(),
  run_id: z.string().min(1),
  resume_summary: ResumeSummarySchema,
  recover_result: RecoverResultSchema.nullable(),
  guide_request: ProductGuideResumeRequestSchema,
  guide_response: z.object({
    status: z.number().int().nonnegative(),
    request_id: z.string().nullable(),
    data: ProductGuideResumePayloadSchema,
  }),
  tool_feedback_request: ProductToolFeedbackResumeRequestSchema.nullable(),
  tool_feedback_response: z.object({
    status: z.number().int().nonnegative(),
    request_id: z.string().nullable(),
    data: ProductToolFeedbackResumePayloadSchema,
  }).nullable(),
});
export type AionisManifestResumeResult = z.infer<typeof ResumeResultSchema>;

type SharedNetworkOptions = {
  baseUrl: string;
  timeoutMs?: number;
  apiKey?: string;
  authBearer?: string;
  adminToken?: string;
  requestId?: string;
  resumedAt?: string;
};

type ResumeOptions = SharedNetworkOptions & {
  queryText?: string;
  runId?: string;
  tenantId?: string;
  scope?: string;
  candidates: string[];
  strict?: boolean;
  includeShadow?: boolean;
  rulesLimit?: number;
  feedbackOutcome?: "positive" | "negative" | "neutral";
  feedbackTarget?: "tool" | "all";
  feedbackNote?: string;
  feedbackInputText?: string;
  feedbackSelectedTool?: string;
  feedbackActor?: string;
};

type ResumeFromSourceOptions = ResumeOptions & {
  source: string;
  inputPath: string;
  actor?: string;
  memoryLane?: "private" | "shared";
  title?: string;
  tags?: string[];
  repoRoot?: string | null;
  filePath?: string | null;
  symbol?: string | null;
  currentStage?: "triage" | "patch" | "review" | "resume";
  activeRole?: "orchestrator" | "triage" | "patch" | "review" | "resume";
  handoffKind?: "patch_handoff" | "review_handoff" | "task_handoff";
  limit?: number;
  allowCompileErrors?: boolean;
};

function joinUrl(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

function withTimeout(timeoutMs: number): { signal?: AbortSignal; cancel: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return {
    signal: controller.signal,
    cancel: () => clearTimeout(timer),
  };
}

async function parseResponseBody(res: Response): Promise<unknown> {
  const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
  if (contentType.includes("application/json")) return res.json();
  const text = await res.text();
  return text.length > 0 ? text : null;
}

function buildHeaders(args: {
  apiKey?: string;
  authBearer?: string;
  adminToken?: string;
  requestId?: string;
}): Record<string, string> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (args.apiKey) headers["x-api-key"] = args.apiKey;
  if (args.adminToken) headers["x-admin-token"] = args.adminToken;
  if (args.authBearer) {
    headers.authorization = args.authBearer.toLowerCase().startsWith("bearer ")
      ? args.authBearer
      : `Bearer ${args.authBearer}`;
  }
  if (args.requestId) headers["x-request-id"] = args.requestId;
  return headers;
}

function extractRequestId(headers: Headers): string | null {
  return headers.get("x-request-id") ?? headers.get("request-id") ?? null;
}

function firstString(...values: Array<unknown>): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim().length > 0) return value;
  }
  return undefined;
}

function maybeRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function maybeRecords(value: unknown): Array<Record<string, unknown>> | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.filter((entry): entry is Record<string, unknown> =>
    !!entry && typeof entry === "object" && !Array.isArray(entry));
}

function readString(record: Record<string, unknown> | null | undefined, key: string): string | null {
  const value = record?.[key];
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function readNonNegativeInt(record: Record<string, unknown> | null | undefined, key: string): number | null {
  const value = record?.[key];
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;
}

function buildResumeContext(recoverResult: AionisManifestRecoverResult) {
  const recovered = recoverResult.recover_response.data;
  return {
    intent: "doc_resume",
    workflow_kind: "aionis_manifest",
    handoff_anchor: recovered.anchor,
    ...(recovered.control_profile_v1 ? { control_profile_v1: recovered.control_profile_v1 } : {}),
    ...((recovered as Record<string, unknown>).execution_result_summary
      ? { execution_result_summary: (recovered as Record<string, unknown>).execution_result_summary }
      : {}),
    ...(maybeRecords((recovered as Record<string, unknown>).execution_artifacts)
      ? { execution_artifacts: maybeRecords((recovered as Record<string, unknown>).execution_artifacts) }
      : {}),
    ...(maybeRecords((recovered as Record<string, unknown>).execution_evidence)
      ? { execution_evidence: maybeRecords((recovered as Record<string, unknown>).execution_evidence) }
      : {}),
  };
}

export function buildProductGuideResumeRequest(args: {
  recoverResult: AionisManifestRecoverResult;
  queryText?: string;
  runId?: string;
  tenantId?: string;
  scope?: string;
  candidates: string[];
  strict?: boolean;
  includeShadow?: boolean;
  rulesLimit?: number;
}): ProductGuideResumeRequest {
  const recovered = args.recoverResult.recover_response.data;
  const executionReady = maybeRecord(recovered.execution_ready_handoff);
  const handoff = maybeRecord(recovered.handoff);
  const executionState = maybeRecord(recovered.execution_state_v1);
  return ProductGuideResumeRequestSchema.parse({
    tenant_id: args.tenantId ?? recovered.tenant_id,
    scope: args.scope ?? recovered.scope,
    query_text: args.queryText ?? firstString(
      executionReady?.next_action,
      executionState?.task_brief,
      handoff?.summary,
      recovered.anchor,
    ) ?? "resume recovered handoff",
    mode: "full_power",
    run_id: args.runId ?? randomUUID(),
    context: buildResumeContext(args.recoverResult),
    execution_state_v1: executionState ?? undefined,
    execution_packet_v1: maybeRecord(recovered.execution_packet_v1) ?? undefined,
    tool_candidates: args.candidates,
    tool_strict: args.strict ?? true,
    include_shadow: args.includeShadow ?? false,
    rules_limit: args.rulesLimit ?? 50,
    include_packets: true,
  });
}

export function buildProductToolFeedbackResumeRequest(args: {
  guideRequest: ProductGuideResumeRequest;
  guideResponse: ProductGuideResumePayload;
  outcome: "positive" | "negative" | "neutral";
  actor?: string;
  note?: string;
  inputText?: string;
  target?: "tool" | "all";
  selectedTool?: string;
}): ProductToolFeedbackResumeRequest {
  const receipt = args.guideResponse.tool_selection;
  if (!receipt) throw new Error("Guide did not expose a tool-selection receipt for feedback.");
  const selectedTool = args.selectedTool ?? receipt.selected_tool;
  if (!selectedTool) throw new Error("Guide tool-selection receipt did not select a tool.");
  return ProductToolFeedbackResumeRequestSchema.parse({
    feedback_kind: "tool_selection",
    tenant_id: args.guideResponse.tenant_id,
    scope: args.guideResponse.scope,
    actor: args.actor,
    guide_trace_id: args.guideResponse.guide_trace_id,
    decision_id: receipt.decision_id,
    run_id: receipt.run_id,
    selected_tool: selectedTool,
    candidates: receipt.candidates,
    outcome: args.outcome,
    context: args.guideRequest.context,
    include_shadow: args.guideRequest.include_shadow,
    rules_limit: args.guideRequest.rules_limit,
    target: args.target ?? "tool",
    note: args.note,
    input_text: args.inputText ?? args.note ?? args.guideRequest.query_text,
  });
}

async function postJson(args: {
  baseUrl: string;
  path: string;
  body: Record<string, unknown>;
  timeoutMs?: number;
  apiKey?: string;
  authBearer?: string;
  adminToken?: string;
  requestId?: string;
}) {
  const timeout = withTimeout(args.timeoutMs ?? 10_000);
  try {
    const res = await fetch(joinUrl(args.baseUrl, args.path), {
      method: "POST",
      headers: buildHeaders(args),
      body: JSON.stringify(args.body),
      signal: timeout.signal,
    });
    const body = await parseResponseBody(res);
    if (!res.ok) {
      const message =
        body && typeof body === "object" && "message" in body && typeof (body as Record<string, unknown>).message === "string"
          ? String((body as Record<string, unknown>).message)
          : `${args.path} failed with status ${res.status}`;
      throw new Error(message);
    }
    return { status: res.status, request_id: extractRequestId(res.headers), body };
  } finally {
    timeout.cancel();
  }
}

export async function resumeRecoveredAionisManifest(args: ResumeOptions & {
  recoverResult: unknown;
  inputKind?: ResumeInputKind;
}): Promise<AionisManifestResumeResult> {
  const recoverResult = RecoverResultSchema.parse(args.recoverResult);
  const guideRequest = buildProductGuideResumeRequest({
    recoverResult,
    queryText: args.queryText,
    runId: args.runId,
    tenantId: args.tenantId,
    scope: args.scope,
    candidates: args.candidates,
    strict: args.strict,
    includeShadow: args.includeShadow,
    rulesLimit: args.rulesLimit,
  });
  const guideWrite = await postJson({
    baseUrl: args.baseUrl,
    path: AIONIS_MANIFEST_RESUME_PRODUCT_PATHS.guide,
    body: guideRequest,
    timeoutMs: args.timeoutMs,
    apiKey: args.apiKey,
    authBearer: args.authBearer,
    adminToken: args.adminToken,
    requestId: args.requestId,
  });
  const guideResponse = ProductGuideResumePayloadSchema.parse(guideWrite.body);

  let toolFeedbackRequest: ProductToolFeedbackResumeRequest | null = null;
  let toolFeedbackResponse: {
    status: number;
    request_id: string | null;
    data: ProductToolFeedbackResumePayload;
  } | null = null;
  if (args.feedbackOutcome) {
    toolFeedbackRequest = buildProductToolFeedbackResumeRequest({
      guideRequest,
      guideResponse,
      outcome: args.feedbackOutcome,
      actor: args.feedbackActor,
      note: args.feedbackNote,
      inputText: args.feedbackInputText,
      target: args.feedbackTarget,
      selectedTool: args.feedbackSelectedTool,
    });
    const feedbackWrite = await postJson({
      baseUrl: args.baseUrl,
      path: AIONIS_MANIFEST_RESUME_PRODUCT_PATHS.feedback,
      body: toolFeedbackRequest,
      timeoutMs: args.timeoutMs,
      apiKey: args.apiKey,
      authBearer: args.authBearer,
      adminToken: args.adminToken,
      requestId: args.requestId,
    });
    toolFeedbackResponse = {
      status: feedbackWrite.status,
      request_id: feedbackWrite.request_id,
      data: ProductToolFeedbackResumePayloadSchema.parse(feedbackWrite.body),
    };
  }

  const receipt = guideResponse.tool_selection ?? null;
  const preStatus = receipt ? "decision_recorded" : null;
  const runLifecycle = maybeRecord(toolFeedbackResponse?.data.run_lifecycle);
  const postStatus = readString(maybeRecord(runLifecycle?.lifecycle), "status");
  const lifecycleTransition = preStatus && postStatus && preStatus !== postStatus
    ? `${preStatus} -> ${postStatus}`
    : null;
  const feedbackWritten = toolFeedbackResponse !== null;
  const lifecycleAdvanced = lifecycleTransition !== null;
  const feedbackResult = maybeRecord(toolFeedbackResponse?.data.feedback_result);
  const resumeSummary = ResumeSummarySchema.parse({
    selected_tool: receipt?.selected_tool ?? null,
    decision_id: receipt?.decision_id ?? null,
    run_id: receipt?.run_id ?? guideRequest.run_id,
    resume_state: !feedbackWritten ? "inspection_only" : lifecycleAdvanced ? "lifecycle_advanced" : "feedback_applied",
    feedback_written: feedbackWritten,
    feedback_outcome: args.feedbackOutcome ?? null,
    pre_feedback_run_status: preStatus,
    post_feedback_run_status: postStatus,
    lifecycle_transition: lifecycleTransition,
    lifecycle_advanced: lifecycleAdvanced,
    feedback_updated_rules: readNonNegativeInt(feedbackResult, "updated_rules"),
  });

  return ResumeResultSchema.parse({
    resume_result_version: AIONIS_MANIFEST_RESUME_RESULT_VERSION,
    resumed_at: args.resumedAt ?? new Date().toISOString(),
    base_url: args.baseUrl,
    input_kind: args.inputKind ?? "recover-result",
    source_doc_id: recoverResult.source_doc_id,
    source_doc_version: recoverResult.source_doc_version,
    run_id: resumeSummary.run_id,
    resume_summary: resumeSummary,
    recover_result: recoverResult,
    guide_request: guideRequest,
    guide_response: {
      status: guideWrite.status,
      request_id: guideWrite.request_id,
      data: guideResponse,
    },
    tool_feedback_request: toolFeedbackRequest,
    tool_feedback_response: toolFeedbackResponse,
  });
}

export async function resumePublishedAionisManifest(args: ResumeOptions & {
  publishResult: unknown;
}): Promise<AionisManifestResumeResult> {
  const recoverResult = await recoverPublishedAionisManifest({
    publishResult: args.publishResult,
    inputKind: "publish-result",
    baseUrl: args.baseUrl,
    timeoutMs: args.timeoutMs,
    apiKey: args.apiKey,
    authBearer: args.authBearer,
    adminToken: args.adminToken,
    requestId: args.requestId,
    scope: args.scope,
    tenantId: args.tenantId,
  });
  return resumeRecoveredAionisManifest({ ...args, recoverResult, inputKind: "publish-result" });
}

export async function resumeRuntimeHandoff(args: ResumeOptions & {
  runtimeHandoff: unknown;
} & Pick<
  ResumeFromSourceOptions,
  "actor" | "memoryLane" | "title" | "tags" | "repoRoot" | "filePath" | "symbol" | "handoffKind" | "limit" | "allowCompileErrors"
>): Promise<AionisManifestResumeResult> {
  const recoverResult = await recoverRuntimeHandoff({
    runtimeHandoff: args.runtimeHandoff,
    baseUrl: args.baseUrl,
    timeoutMs: args.timeoutMs,
    apiKey: args.apiKey,
    authBearer: args.authBearer,
    adminToken: args.adminToken,
    requestId: args.requestId,
    scope: args.scope,
    tenantId: args.tenantId,
    actor: args.actor,
    memoryLane: args.memoryLane,
    title: args.title,
    tags: args.tags,
    repoRoot: args.repoRoot,
    filePath: args.filePath,
    symbol: args.symbol,
    handoffKind: args.handoffKind,
    limit: args.limit,
  });
  return resumeRecoveredAionisManifest({ ...args, recoverResult, inputKind: "runtime-handoff" });
}

export async function resumeHandoffStoreRequest(args: ResumeOptions & {
  handoffStoreRequest: unknown;
} & Pick<ResumeFromSourceOptions, "repoRoot" | "filePath" | "symbol" | "handoffKind" | "limit">): Promise<AionisManifestResumeResult> {
  const recoverResult = await recoverHandoffStoreRequest({
    handoffStoreRequest: args.handoffStoreRequest,
    baseUrl: args.baseUrl,
    timeoutMs: args.timeoutMs,
    apiKey: args.apiKey,
    authBearer: args.authBearer,
    adminToken: args.adminToken,
    requestId: args.requestId,
    scope: args.scope,
    tenantId: args.tenantId,
    repoRoot: args.repoRoot,
    filePath: args.filePath,
    symbol: args.symbol,
    handoffKind: args.handoffKind,
    limit: args.limit,
  });
  return resumeRecoveredAionisManifest({ ...args, recoverResult, inputKind: "handoff-store-request" });
}

export async function resumeAionisManifestSource(args: ResumeFromSourceOptions): Promise<AionisManifestResumeResult> {
  const recoverResult = await recoverAionisManifestSource({
    source: args.source,
    inputPath: args.inputPath,
    baseUrl: args.baseUrl,
    timeoutMs: args.timeoutMs,
    apiKey: args.apiKey,
    authBearer: args.authBearer,
    adminToken: args.adminToken,
    requestId: args.requestId,
    scope: args.scope,
    tenantId: args.tenantId,
    actor: args.actor,
    memoryLane: args.memoryLane,
    title: args.title,
    tags: args.tags,
    repoRoot: args.repoRoot,
    filePath: args.filePath,
    symbol: args.symbol,
    currentStage: args.currentStage,
    activeRole: args.activeRole,
    handoffKind: args.handoffKind,
    limit: args.limit,
    allowCompileErrors: args.allowCompileErrors,
  });
  return resumeRecoveredAionisManifest({ ...args, recoverResult, inputKind: "source" });
}
