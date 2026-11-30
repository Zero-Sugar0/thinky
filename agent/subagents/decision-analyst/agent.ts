import { defineAgent } from "eve";

export default defineAgent({
  description:
    "Structure consequential choices, compare realistic alternatives against the user's priorities, surface uncertainty and downside risk, and recommend a reversible next step.",
  model: "anthropic/claude-haiku-5.5",
});
