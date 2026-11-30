import { defineAgent } from "eve";

export default defineAgent({
  description:
    "Teach a topic at the learner's level with clear explanations, worked examples, retrieval practice, and an adaptive next step.",
  model: "anthropic/claude-haiku-5.5",
});
