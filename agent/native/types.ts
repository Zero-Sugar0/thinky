// Shape the registry needs from an Eve tool. Eve stores input schemas in the Standard
// Schema format, so validation and JSON Schema go through "~standard" and need no Zod import.
export interface NativeTool {
  description: string;
  inputSchema: unknown;
  execute: (...args: never[]) => unknown;
  /** Set on tools that need the owner's approval. The native caller refuses them. */
  approval?: unknown;
}

interface StandardSchemaLike {
  "~standard": {
    validate: (value: unknown) => unknown | Promise<unknown>;
    jsonSchema?: { input?: (options: { target: string }) => unknown };
  };
}

export function isStandardSchema(schema: unknown): schema is StandardSchemaLike {
  return typeof schema === "object" && schema !== null && "~standard" in schema;
}

/** JSON Schema for the tool's input, or the schema as given when it already is JSON. */
export function inputJsonSchema(schema: unknown): unknown {
  if (isStandardSchema(schema) && schema["~standard"].jsonSchema?.input) {
    return schema["~standard"].jsonSchema.input({ target: "draft-2020-12" });
  }
  return schema;
}
