import { getServerSession } from "next-auth";
import { trashEmails, untrashEmails, getGmailClient } from "@/lib/gmail";
import { authOptions } from "@/lib/auth";
import { isDemoMode } from "@/lib/demo-mode";
import { ApiError } from "@/lib/api-helpers";

export type EmailActionType = "trash" | "untrash" | "archive" | "mark_read";

export interface EmailActionResult {
  message: string;
  success: number;
  failed: number;
  trashedIds?: string[];
}

// Execute email actions with demo mode support and batching
export async function executeEmailAction(
  actionType: EmailActionType,
  messageIds: string[]
): Promise<EmailActionResult> {
  // Validate input
  if (!messageIds || messageIds.length === 0) {
    throw new ApiError("No message IDs provided", 400);
  }

  if (!["trash", "untrash", "archive", "mark_read"].includes(actionType)) {
    throw new ApiError("Invalid action type", 400);
  }

  // Check demo mode
  if (isDemoMode(messageIds)) {
    return handleDemoAction(actionType, messageIds);
  }

  // Real Gmail API mode
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    throw new ApiError("Unauthorized", 401);
  }

  const accessToken = (session as any).accessToken;
  if (!accessToken) {
    throw new ApiError("No access token", 401);
  }

  return handleRealAction(actionType, messageIds, accessToken);
}

// Handle action in demo mode with simulated delays
async function handleDemoAction(
  actionType: EmailActionType,
  messageIds: string[]
): Promise<EmailActionResult> {
  // Simulate network delay
  await new Promise((resolve) => setTimeout(resolve, 400 + Math.random() * 200));

  const messageMap = {
    trash: `${messageIds.length} mail silindi`,
    untrash: `${messageIds.length} mail geri alındı`,
    archive: `${messageIds.length} mail arşivlendi`,
    mark_read: `${messageIds.length} mail okundu işaretlendi`,
  };

  return {
    message: messageMap[actionType],
    success: messageIds.length,
    failed: 0,
    ...(actionType === "trash" && { trashedIds: messageIds }),
  };
}

// Handle action using real Gmail API
async function handleRealAction(
  actionType: EmailActionType,
  messageIds: string[],
  accessToken: string
): Promise<EmailActionResult> {
  switch (actionType) {
    case "trash": {
      const result = await trashEmails(accessToken, messageIds);
      return {
        message: `${result.success} mail silindi, ${result.failed} başarısız`,
        ...result,
        trashedIds: messageIds,
      };
    }

    case "untrash": {
      const result = await untrashEmails(accessToken, messageIds);
      return {
        message: `${result.success} mail geri alındı`,
        ...result,
      };
    }

    case "archive": {
      const result = await archiveEmails(accessToken, messageIds);
      return {
        message: `${result.success} mail arşivlendi, ${result.failed} başarısız`,
        ...result,
      };
    }

    case "mark_read": {
      const result = await markEmailsAsRead(accessToken, messageIds);
      return {
        message: `${result.success} mail okundu işaretlendi`,
        ...result,
      };
    }

    default:
      throw new ApiError("Unknown action type", 400);
  }
}

// Archive emails by removing INBOX label
async function archiveEmails(
  accessToken: string,
  messageIds: string[]
): Promise<{ success: number; failed: number }> {
  const gmail = getGmailClient(accessToken);
  let success = 0;
  let failed = 0;

  for (let i = 0; i < messageIds.length; i += 10) {
    const batch = messageIds.slice(i, i + 10);
    const results = await Promise.all(
      batch.map((id: string) =>
        gmail.users.messages
          .modify({
            userId: "me",
            id,
            requestBody: { removeLabelIds: ["INBOX"] },
          })
          .then(() => true)
          .catch(() => false)
      )
    );
    success += results.filter(Boolean).length;
    failed += results.filter((r) => !r).length;
  }

  return { success, failed };
}

// Mark emails as read
async function markEmailsAsRead(
  accessToken: string,
  messageIds: string[]
): Promise<{ success: number; failed: number }> {
  const gmail = getGmailClient(accessToken);
  let success = 0;
  let failed = 0;

  for (let i = 0; i < messageIds.length; i += 10) {
    const batch = messageIds.slice(i, i + 10);
    const results = await Promise.all(
      batch.map((id: string) =>
        gmail.users.messages
          .modify({
            userId: "me",
            id,
            requestBody: { removeLabelIds: ["UNREAD"] },
          })
          .then(() => true)
          .catch(() => false)
      )
    );
    success += results.filter(Boolean).length;
    failed += results.filter((r) => !r).length;
  }

  return { success, failed };
}
