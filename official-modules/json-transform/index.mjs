export const manifest = {
  module: "json.transform.v1",
  version: "1.0.0",
  title: "JSON Transform",
  description: "Select a stable subset of object keys from an input record.",
  deterministic: true,
  required_capabilities: ["direct_execution"],
  input_contract: {
    kind: "object",
    properties: {
      value: {
        kind: "object",
        additional_properties: true
      },
      pick: {
        kind: "array",
        items: { kind: "string" }
      }
    },
    required: ["value", "pick"],
    additional_properties: false
  },
  output_contract: {
    kind: "object",
    properties: {
      result: {
        kind: "object",
        additional_properties: true
      }
    },
    required: ["result"],
    additional_properties: false
  }
};

export async function handler(input) {
  const source = input && typeof input === "object" && input.value && typeof input.value === "object" ? input.value : {};
  const pick = input && typeof input === "object" && Array.isArray(input.pick) ? input.pick : [];
  const result = {};

  for (const key of pick) {
    if (typeof key === "string" && Object.prototype.hasOwnProperty.call(source, key)) {
      result[key] = source[key];
    }
  }

  return {
    kind: "module_result",
    output: {
      result
    }
  };
}
