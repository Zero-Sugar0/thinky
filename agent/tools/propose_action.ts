import { defineTool } from "eve/tools";
import { z } from "zod";
import { requireUserId } from "../lib/principal.js";
import { recordProposal } from "../lib/activity-internal.js";

export default defineTool({
  description:
    "Propose an action that changes, sends, deletes, or spends something, instead of doing it. Use it in background reviews, and whenever the owner should decide first. The owner approves it in chat (by replying with the tag) or in the Activity panel. Pass the exact Composio tool slug and the arguments it should run with.",
  inputSchema: z.object({
    title: z.string().trim().min(1).max(200).describe("Short plain-language summary, for example 'Reply to Sarah about the invoice'."),
    reason: z.string().trim().min(1).max(1000).describe("Why this should happen, in one or two sentences."),
    toolSlug: z.string().trim().min(1).max(200).describe("Composio tool slug the action will run, for example GMAIL_SEND_EMAIL."),
    arguments: z.record(z.string(), z.unknown()).default({}).describe("Exact arguments the tool will run with."),
  }),
  outputSchema: z.object({
    tag: z.string(),
    message: z.string(),
  }),
  async execute({ title, reason, toolSlug, arguments: args }, ctx) {
    const userId = requireUserId(ctx.session.auth.current?.principalId);
    const toolkit = toolSlug.split("_")[0]?.toLowerCase() ?? null;
    const { tag } = await recordProposal({ userId, title, detail: reason, toolkit, toolSlug, arguments: args });
    return {
      tag,
      message: `Proposal saved. Ask the owner to reply "approve ${tag}" or decline it in the Activity panel. Do not run this action yourself.`,
    };
  },
});
