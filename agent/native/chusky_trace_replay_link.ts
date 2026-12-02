import { defineTool } from "eve/tools";
import { z } from "zod";
import { callChusky } from "../lib/chusky.js";
import { requireUserId } from "../lib/principal.js";

export default defineTool({
  description: "Create a short-lived link that opens a recorded session trace in the trace viewer, step by step. Send the link to the user unchanged.",
  inputSchema: z.object({ "filename": z.string().describe("Trace file name from chusky_list_traces."), "ttlMinutes": z.number().int().describe("Link lifetime. Default 15.").optional() }),
  outputSchema: z.unknown(),
  async execute(input, ctx) {
    return callChusky("chusky_trace_replay_link", input, requireUserId(ctx.session.auth.current?.principalId));
  },
});
