import { google } from "googleapis";

export function getGmailClient(accessToken: string) {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });
  return google.gmail({ version: "v1", auth });
}

export interface EmailMessage {
  id: string;
  threadId: string;
  from: string;
  fromEmail: string;
  subject: string;
  snippet: string;
  date: string;
  labels: string[];
  isRead: boolean;
  hasUnsubscribe: boolean;
  unsubscribeUrl?: string;
  unsubscribeEmail?: string;
  category: EmailCategory;
  score: number;
}

export type EmailCategory =
  | "promotion"
  | "social"
  | "subscription"
  | "notification"
  | "old_unread"
  | "duplicate_sender"
  | "important"
  | "unknown";

const PROMOTION_KEYWORDS = [
  "unsubscribe",
  "promotion",
  "offer",
  "deal",
  "sale",
  "discount",
  "coupon",
  "free",
  "limited time",
  "act now",
  "buy now",
  "shop now",
  "exclusive",
  "special offer",
  "indirim",
  "kampanya",
  "fırsat",
  "ücretsiz",
  "teklif",
  "abonelikten çık",
];

const SOCIAL_SENDERS = [
  "facebook",
  "twitter",
  "linkedin",
  "instagram",
  "youtube",
  "tiktok",
  "pinterest",
  "reddit",
  "discord",
  "slack",
  "whatsapp",
  "telegram",
];

const NOTIFICATION_KEYWORDS = [
  "notification",
  "alert",
  "reminder",
  "bildirim",
  "uyarı",
  "hatırlatma",
  "verify",
  "confirm",
  "doğrula",
  "onayla",
];

export function categorizeEmail(
  headers: any,
  body: string,
  labels: string[],
  isRead: boolean,
  dateMs: number,
  senderCounts: Map<string, number>
): { category: EmailCategory; score: number; hasUnsubscribe: boolean } {
  const from = (getHeader(headers, "From") || "").toLowerCase();
  const subject = (getHeader(headers, "Subject") || "").toLowerCase();
  const combined = `${from} ${subject} ${body}`.toLowerCase();
  const hasUnsubscribe =
    combined.includes("unsubscribe") ||
    combined.includes("abonelikten") ||
    combined.includes("list-unsubscribe");

  let category: EmailCategory = "unknown";
  let score = 0;

  // Check promotions
  if (labels.includes("CATEGORY_PROMOTIONS")) {
    category = "promotion";
    score = 85;
  }

  // Check social
  if (labels.includes("CATEGORY_SOCIAL")) {
    category = "social";
    score = 75;
  }

  // Keyword-based promotion detection
  const promoMatches = PROMOTION_KEYWORDS.filter((kw) =>
    combined.includes(kw)
  ).length;
  if (promoMatches >= 2 && score < 80) {
    category = "promotion";
    score = Math.min(95, 60 + promoMatches * 10);
  }

  // Social sender detection
  const isSocial = SOCIAL_SENDERS.some((s) => from.includes(s));
  if (isSocial && category === "unknown") {
    category = "social";
    score = 70;
  }

  // Notification detection
  const notifMatches = NOTIFICATION_KEYWORDS.filter((kw) =>
    combined.includes(kw)
  ).length;
  if (notifMatches >= 1 && category === "unknown") {
    category = "notification";
    score = 50 + notifMatches * 10;
  }

  // Subscription detection
  if (hasUnsubscribe && category === "unknown") {
    category = "subscription";
    score = 65;
  }

  // Old unread detection (30+ days)
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  if (!isRead && dateMs < thirtyDaysAgo && category === "unknown") {
    category = "old_unread";
    score = 60;
  }

  // Duplicate sender detection
  const fromEmail = extractEmail(from);
  const senderCount = senderCounts.get(fromEmail) || 0;
  if (senderCount >= 5) {
    if (category === "unknown") category = "duplicate_sender";
    score = Math.max(score, 50 + Math.min(senderCount * 3, 40));
  }

  // If still unknown with low score, might be important
  if (category === "unknown") {
    category = "important";
    score = 10;
  }

  return { category, score, hasUnsubscribe };
}

export function getHeader(headers: any[], name: string): string {
  const h = headers?.find(
    (h: any) => h.name.toLowerCase() === name.toLowerCase()
  );
  return h?.value || "";
}

export function extractEmail(from: string): string {
  const match = from.match(/<([^>]+)>/);
  return match ? match[1].toLowerCase() : from.toLowerCase().trim();
}

export function extractName(from: string): string {
  const match = from.match(/^"?([^"<]+)"?\s*</);
  return match ? match[1].trim() : from.split("@")[0];
}

export async function fetchEmails(
  accessToken: string,
  maxResults: number = 200,
  pageToken?: string
): Promise<{ emails: EmailMessage[], nextPageToken?: string }> {
  const gmail = getGmailClient(accessToken);

  // Fetch message list
  const listRes = await gmail.users.messages.list({
    userId: "me",
    maxResults,
    q: "in:inbox",
    pageToken: pageToken || undefined,
  });

  const messageIds = listRes.data.messages || [];
  const nextPageToken = listRes.data.nextPageToken || undefined;
  
  if (messageIds.length === 0) return { emails: [] };

  // Fetch details in batches of 20
  const emails: EmailMessage[] = [];
  const senderCounts = new Map<string, number>();

  // First pass: count senders
  const batchSize = 20;
  const allDetails: any[] = [];

  for (let i = 0; i < messageIds.length; i += batchSize) {
    const batch = messageIds.slice(i, i + batchSize);
    const details = await Promise.all(
      batch.map((m) =>
        gmail.users.messages
          .get({
            userId: "me",
            id: m.id!,
            format: "metadata",
            metadataHeaders: [
              "From",
              "Subject",
              "Date",
              "List-Unsubscribe",
            ],
          })
          .catch(() => null)
      )
    );

    for (const d of details) {
      if (!d?.data) continue;
      allDetails.push(d.data);
      const from = getHeader(d.data.payload?.headers || [], "From");
      const email = extractEmail(from);
      senderCounts.set(email, (senderCounts.get(email) || 0) + 1);
    }
  }

  // Second pass: categorize
  for (const msg of allDetails) {
    const headers = msg.payload?.headers || [];
    const from = getHeader(headers, "From");
    const subject = getHeader(headers, "Subject");
    const dateStr = getHeader(headers, "Date");
    const labels = msg.labelIds || [];
    const isRead = !labels.includes("UNREAD");
    const dateMs = new Date(dateStr).getTime();
    const snippet = msg.snippet || "";

    const unsubscribeHeader = getHeader(headers, "List-Unsubscribe");
    let unsubscribeUrl, unsubscribeEmail;
    if (unsubscribeHeader) {
      const urlMatch = unsubscribeHeader.match(/<([^>]+)>/g);
      if (urlMatch) {
        urlMatch.forEach((m) => {
          const val = m.replace(/[<>]/g, "");
          if (val.startsWith("http")) unsubscribeUrl = val;
          if (val.startsWith("mailto:")) unsubscribeEmail = val.replace("mailto:", "").split("?")[0];
        });
      }
    }

    const { category, score, hasUnsubscribe } = categorizeEmail(
      headers,
      snippet,
      labels,
      isRead,
      dateMs,
      senderCounts
    );

    emails.push({
      id: msg.id,
      threadId: msg.threadId,
      from: extractName(from),
      fromEmail: extractEmail(from),
      subject,
      snippet,
      date: dateStr,
      labels,
      isRead,
      hasUnsubscribe: hasUnsubscribe || !!unsubscribeHeader,
      unsubscribeUrl,
      unsubscribeEmail,
      category,
      score,
    });
  }

  return { emails: emails.sort((a, b) => b.score - a.score), nextPageToken };
}

export async function trashEmails(
  accessToken: string,
  messageIds: string[]
): Promise<{ success: number; failed: number }> {
  const gmail = getGmailClient(accessToken);
  let success = 0;
  let failed = 0;

  // Batch trash
  for (let i = 0; i < messageIds.length; i += 10) {
    const batch = messageIds.slice(i, i + 10);
    const results = await Promise.all(
      batch.map((id) =>
        gmail.users.messages
          .trash({ userId: "me", id })
          .then(() => true)
          .catch(() => false)
      )
    );
    success += results.filter(Boolean).length;
    failed += results.filter((r) => !r).length;
  }

  return { success, failed };
}

export async function untrashEmails(
  accessToken: string,
  messageIds: string[]
): Promise<{ success: number; failed: number }> {
  const gmail = getGmailClient(accessToken);
  let success = 0;
  let failed = 0;

  for (const id of messageIds) {
    try {
      await gmail.users.messages.untrash({ userId: "me", id });
      success++;
    } catch {
      failed++;
    }
  }

  return { success, failed };
}
