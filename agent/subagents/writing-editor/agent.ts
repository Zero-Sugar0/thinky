import { defineAgent } from "eve";

export default defineAgent({
  description:
    "Draft, revise, and critique writing while preserving the user's intent, audience, voice, factual claims, and requested format.",
  model: "anthropic/claude-haiku-5.5",
});
