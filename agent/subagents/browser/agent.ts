import { defineAgent } from "eve";

export default defineAgent({
  description:
    "Browse real websites for the owner: open pages, read and extract content, fill forms, take screenshots, hand a tab to the owner for a login or a check, and buy with the owner's approval. Works through chuskybrowser.",
  model: "anthropic/claude-haiku-5.5",
});
