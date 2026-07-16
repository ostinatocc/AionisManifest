import assert from "node:assert/strict";
import test from "node:test";

import {
  AIONIS_MANIFEST_RESUME_PRODUCT_PATHS,
  AIONIS_MANIFEST_RESUME_RESULT_VERSION,
  ProductGuideResumePayloadSchema,
  ProductToolSelectionReceiptSchema,
  RecoverResultSchema,
  ResumeResultSchema,
  buildProductGuideResumeRequest,
  buildProductToolFeedbackResumeRequest,
} from "../src/index.js";

function recoverFixture() {
  return RecoverResultSchema.parse({
    recover_result_version: "aionis_manifest_recover_result_v1",
    recovered_at: "2026-07-10T00:00:00.000Z",
    base_url: "http://127.0.0.1:3001",
    input_kind: "publish-result",
    source_doc_id: "manifest-resume-test",
    source_doc_version: "v1",
    publish_result: null,
    recover_request: {
      tenant_id: "default",
      scope: "manifest-resume",
      anchor: "manifest-resume-anchor",
    },
    recover_response: {
      status: 200,
      request_id: null,
      data: {
        tenant_id: "default",
        scope: "manifest-resume",
        handoff_kind: "task_handoff",
        anchor: "manifest-resume-anchor",
        matched_nodes: 1,
        handoff: { summary: "Continue the recovered Manifest workflow." },
        execution_ready_handoff: {
          next_action: "Continue the verified Manifest workflow.",
        },
        execution_state_v1: {
          state_version: 1,
          task_brief: "Continue the verified Manifest workflow.",
        },
        execution_packet_v1: {
          packet_version: 1,
        },
        execution_result_summary: {
          status: "passed",
        },
        execution_artifacts: [{ kind: "manifest" }],
        execution_evidence: [{ status: "passed" }],
      },
    },
  });
}

function guidePayload() {
  return ProductGuideResumePayloadSchema.parse({
    contract_version: "aionis_guide_result_v1",
    tenant_id: "default",
    scope: "manifest-resume",
    consumer_agent_id: "local-user",
    guide_trace_id: "guide_trace:manifest-resume",
    agent_context: { contract_version: "aionis_agent_context_v1" },
    tool_selection: {
      contract_version: "aionis_tool_selection_receipt_v1",
      decision_id: "4f5872dd-bdef-4bd6-8db6-f4643bc15d3f",
      decision_uri: "aionis://default/manifest-resume/decision/4f5872dd-bdef-4bd6-8db6-f4643bc15d3f",
      run_id: "run:manifest-resume",
      selected_tool: "read",
      candidates: ["read", "bash"],
      policy_sha256: "a".repeat(64),
      source_rule_ids: [],
      created_at: "2026-07-10T00:01:00.000Z",
    },
    guide_packet: {},
    memory_packet: null,
    source_map: { routes_used: ["/v1/guide"] },
  });
}

test("Manifest resume exposes only public product paths", () => {
  assert.deepEqual(AIONIS_MANIFEST_RESUME_PRODUCT_PATHS, {
    guide: "/v1/guide",
    feedback: "/v1/feedback",
  });
  assert.equal(JSON.stringify(AIONIS_MANIFEST_RESUME_PRODUCT_PATHS).includes("/v1/memory/"), false);
});

test("Manifest accepts old and provenance-bound tool-selection receipts", () => {
  const legacyReceipt = guidePayload().tool_selection;
  assert.ok(legacyReceipt);
  assert.equal(legacyReceipt.context_sha256, undefined);
  assert.equal(legacyReceipt.rule_evaluation_sha256, undefined);

  const provenanceBoundReceipt = ProductToolSelectionReceiptSchema.parse({
    ...legacyReceipt,
    context_sha256: "b".repeat(64),
    rule_evaluation_sha256: "c".repeat(64),
  });
  assert.equal(provenanceBoundReceipt.context_sha256, "b".repeat(64));
  assert.equal(provenanceBoundReceipt.rule_evaluation_sha256, "c".repeat(64));

  assert.equal(ProductToolSelectionReceiptSchema.safeParse({
    ...legacyReceipt,
    context_sha256: "B".repeat(64),
  }).success, false);
  assert.equal(ProductToolSelectionReceiptSchema.safeParse({
    ...legacyReceipt,
    rule_evaluation_sha256: "c".repeat(63),
  }).success, false);
});

test("Manifest resume guide builder carries recovered continuity and tool policy", () => {
  const request = buildProductGuideResumeRequest({
    recoverResult: recoverFixture(),
    runId: "run:manifest-resume",
    candidates: ["read", "bash"],
    strict: false,
    includeShadow: true,
    rulesLimit: 25,
  });

  assert.equal(request.query_text, "Continue the verified Manifest workflow.");
  assert.equal(request.run_id, "run:manifest-resume");
  assert.deepEqual(request.tool_candidates, ["read", "bash"]);
  assert.equal(request.tool_strict, false);
  assert.equal(request.include_shadow, true);
  assert.equal(request.rules_limit, 25);
  assert.equal(request.include_packets, true);
  assert.deepEqual(request.execution_state_v1, {
    state_version: 1,
    task_brief: "Continue the verified Manifest workflow.",
  });
  assert.deepEqual(request.context.execution_result_summary, { status: "passed" });
  assert.deepEqual(request.context.execution_artifacts, [{ kind: "manifest" }]);
  assert.deepEqual(request.context.execution_evidence, [{ status: "passed" }]);
});

test("Manifest tool feedback is bound to the guide receipt", () => {
  const guideRequest = buildProductGuideResumeRequest({
    recoverResult: recoverFixture(),
    runId: "run:manifest-resume",
    candidates: ["read", "bash"],
  });
  const guideResponse = guidePayload();
  const feedback = buildProductToolFeedbackResumeRequest({
    guideRequest,
    guideResponse,
    outcome: "positive",
    actor: "manifest-agent",
    note: "The selected tool completed the verified continuation.",
  });

  assert.equal(feedback.feedback_kind, "tool_selection");
  assert.equal(feedback.guide_trace_id, guideResponse.guide_trace_id);
  assert.equal(feedback.decision_id, guideResponse.tool_selection?.decision_id);
  assert.equal(feedback.run_id, guideResponse.tool_selection?.run_id);
  assert.equal(feedback.selected_tool, guideResponse.tool_selection?.selected_tool);
  assert.deepEqual(feedback.candidates, guideResponse.tool_selection?.candidates);
  assert.deepEqual(feedback.context, guideRequest.context);
});

test("Manifest refuses feedback when guide did not expose a tool decision", () => {
  const guideRequest = buildProductGuideResumeRequest({
    recoverResult: recoverFixture(),
    runId: "run:manifest-resume",
    candidates: ["read", "bash"],
  });
  const guideResponse = ProductGuideResumePayloadSchema.parse({
    ...guidePayload(),
    tool_selection: undefined,
  });
  assert.throws(() => buildProductToolFeedbackResumeRequest({
    guideRequest,
    guideResponse,
    outcome: "positive",
  }), /did not expose a tool-selection receipt/);
});

test("Manifest v2 result keeps the public guide receipt without legacy route payloads", () => {
  const guideRequest = buildProductGuideResumeRequest({
    recoverResult: recoverFixture(),
    runId: "run:manifest-resume",
    candidates: ["read", "bash"],
  });
  const guideResponse = guidePayload();
  const result = ResumeResultSchema.parse({
    resume_result_version: AIONIS_MANIFEST_RESUME_RESULT_VERSION,
    resumed_at: "2026-07-10T00:02:00.000Z",
    base_url: "http://127.0.0.1:3001",
    input_kind: "recover-result",
    source_doc_id: "manifest-resume-test",
    source_doc_version: "v1",
    run_id: "run:manifest-resume",
    resume_summary: {
      selected_tool: "read",
      decision_id: guideResponse.tool_selection?.decision_id,
      run_id: "run:manifest-resume",
      resume_state: "inspection_only",
      feedback_written: false,
      feedback_outcome: null,
      pre_feedback_run_status: "decision_recorded",
      post_feedback_run_status: null,
      lifecycle_transition: null,
      lifecycle_advanced: false,
      feedback_updated_rules: null,
    },
    recover_result: recoverFixture(),
    guide_request: guideRequest,
    guide_response: { status: 200, request_id: null, data: guideResponse },
    tool_feedback_request: null,
    tool_feedback_response: null,
  });

  assert.equal(result.resume_result_version, "aionis_manifest_resume_result_v2");
  assert.equal("context_assemble_response" in result, false);
  assert.equal("tools_select_response" in result, false);
  assert.equal(result.resume_summary.decision_id, guideResponse.tool_selection?.decision_id);
});
