const TOOLKIT_LABELS: Record<string, string> = {
  airtable: "Airtable",
  asana: "Asana",
  clickup: "ClickUp",
  discord: "Discord",
  dropbox: "Dropbox",
  github: "GitHub",
  gmail: "Gmail",
  googlecalendar: "Google Calendar",
  googledocs: "Google Docs",
  googledrive: "Google Drive",
  googlemeet: "Google Meet",
  googlesheets: "Google Sheets",
  hubspot: "HubSpot",
  jira: "Jira",
  linear: "Linear",
  microsoftteams: "Microsoft Teams",
  notion: "Notion",
  outlook: "Outlook",
  salesforce: "Salesforce",
  slack: "Slack",
  todoist: "Todoist",
  trello: "Trello",
  twitter: "X",
  zoom: "Zoom",
};

const TOOL_SLUG_PATTERN = /^[A-Z0-9]+(?:_[A-Z0-9]+)+$/;

export function humanizeWords(value: string): string {
  const words = value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Composio action slugs look like GMAIL_FETCH_EMAILS: an uppercase toolkit prefix, then the action. */
export function isToolSlug(value: string): boolean {
  return TOOL_SLUG_PATTERN.test(value.trim());
}

export function toolkitFromSlug(toolSlug: string): string | null {
  return isToolSlug(toolSlug) ? toolSlug.trim().split("_")[0] ?? null : null;
}

export function toolkitLabel(toolkit: string | null | undefined): string | null {
  const trimmed = toolkit?.trim();
  if (!trimmed) return null;
  return TOOLKIT_LABELS[trimmed.toLowerCase().replace(/[^a-z0-9]/g, "")] ?? humanizeWords(trimmed);
}

/** GMAIL_FETCH_EMAILS becomes "Fetch emails"; the toolkit is shown separately as "Gmail". */
export function actionLabel(toolSlug: string): string {
  const slug = toolSlug.trim();
  if (!isToolSlug(slug)) return humanizeWords(slug);
  const [, ...actionParts] = slug.split("_");
  return humanizeWords(actionParts.join("_"));
}

/** Titles recorded before readable labels existed may still hold a raw slug. */
export function displayActivityTitle(title: string): string {
  return isToolSlug(title) ? actionLabel(title) : title;
}

export function resolveActionTitle(summary: string | undefined, toolSlug: string): string {
  const trimmed = summary?.trim() ?? "";
  return trimmed && !isToolSlug(trimmed) ? trimmed : actionLabel(toolSlug);
}
