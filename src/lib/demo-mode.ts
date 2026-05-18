import type { Session } from "next-auth";

// Detect if we're in demo mode based on message IDs starting with "demo-"
export function isDemoMode(messageIds: string[]): boolean {
  if (!messageIds || messageIds.length === 0) {
    return false;
  }
  return messageIds[0]?.startsWith("demo-") === true;
}

// Detect if we have a valid real session with Gmail access
export function isDemoSession(session: Session | null): boolean {
  return !session?.user?.email || !(session as any)?.accessToken;
}

// Check if action should use demo data or real Gmail API
export function shouldUseDemoMode(
  messageIds: string[],
  session: Session | null
): boolean {
  return isDemoMode(messageIds) || isDemoSession(session);
}
