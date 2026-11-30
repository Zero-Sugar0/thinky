import { defineTool } from "eve/tools";
import { z } from "zod";
import { NATIVE_TOOLS } from "../native/registry.js";
import { inputJsonSchema } from "../native/types.js";

/**
 * Searches the native tool registry. Use it to find a tool by what it does, then
 * read its schema with `name` before calling it through call_native_tool.
 */
export default defineTool({
  description:
    "Find a native Thinky tool. Pass `query` in plain words to search what the tool does (tasks, weather, images, check-ins, math, time). Pass `name` to read one tool's full description and input schema before calling it with call_native_tool. Composio app tools are not here; use composio_search for those.",
  inputSchema: z.object({
    query: z.string().trim().max(200).optional(),
    name: z.string().trim().max(100).optional(),
  }),
  outputSchema: z.object({
    matches: z.array(z.object({
      name: z.string(),
      description: z.string(),
    })),
    schema: z.unknown().optional(),
    error: z.string().optional(),
  }),
  async execute({ query, name }) {
    if (name) {
      const entry = NATIVE_TOOLS[name];
      if (!entry) {
        return { matches: [], error: `No native tool named "${name}". Search with query first.` };
      }
      return {
        matches: [{ name, description: entry.tool.description }],
        schema: inputJsonSchema(entry.tool.inputSchema),
      };
    }

    const terms = (query ?? "").toLowerCase().split(/[^a-z0-9]+/).filter(term => term.length > 1);
    if (terms.length === 0) {
      return {
        matches: Object.entries(NATIVE_TOOLS).map(([toolName, entry]) => ({
          name: toolName,
          description: entry.tool.description.slice(0, 160),
        })),
      };
    }

    const scored = Object.entries(NATIVE_TOOLS)
      .map(([toolName, entry]) => {
        const haystack = `${toolName.replace(/[-_]/g, " ")} ${entry.hints} ${entry.tool.description}`.toLowerCase();
        const score = terms.reduce((total, term) => total + (haystack.includes(term) ? 1 : 0), 0);
        return { toolName, entry, score };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    return {
      matches: scored.map(item => ({
        name: item.toolName,
        description: item.entry.tool.description.slice(0, 160),
      })),
    };
  },
});
