import { getComposioClient } from "~~/server/utils/composio";

export interface ActiveConnection {
  id: string;
  toolkitSlug: string;
}

/**
 * Every active connected account for the user. Composio pages this list, so read
 * all pages: a single page silently marks connected apps as "Not connected".
 */
export async function listActiveConnections(userId: string): Promise<ActiveConnection[]> {
  const composio = getComposioClient();
  if (!composio) return [];

  const connections: ActiveConnection[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | undefined;

  do {
    const page = await composio.connectedAccounts.list({
      userIds: [userId],
      statuses: ["ACTIVE"],
      limit: 100,
      cursor,
    });

    for (const account of page.items) {
      if (account.isDisabled || !account.toolkit?.slug) continue;
      connections.push({ id: account.id, toolkitSlug: account.toolkit.slug });
    }

    const next = page.nextCursor ?? undefined;
    if (next && seenCursors.has(next)) {
      throw new Error("Composio returned a repeated connected-account cursor");
    }
    if (next) seenCursors.add(next);
    cursor = next;
  } while (cursor);

  return connections;
}
