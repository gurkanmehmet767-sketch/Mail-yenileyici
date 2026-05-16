import { getServerSession } from "next-auth";
import { NextResponse, NextRequest } from "next/server";
import { fetchEmails } from "@/lib/gmail";
import { generateDemoEmails, generateDemoStats, generateDemoTopSenders } from "@/lib/demo-data";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    // Demo mode fallback: if no session or no access token, use demo data
    const accessToken = (session as any)?.accessToken;

    const pageToken = req.nextUrl.searchParams.get("pageToken") || undefined;
    let emails;
    let nextPageToken;
    
    if (accessToken) {
      // Real Gmail API mode
      const maxResults = parseInt(process.env.GMAIL_MAX_RESULTS || "200");
      const result = await fetchEmails(accessToken, maxResults, pageToken);
      emails = result.emails;
      nextPageToken = result.nextPageToken;
    } else {
      // Demo mode with realistic generated data
      emails = generateDemoEmails();
    }

    // Build stats
    const stats = accessToken
      ? {
          total: emails.length,
          promotions: emails.filter((e) => e.category === "promotion").length,
          social: emails.filter((e) => e.category === "social").length,
          subscriptions: emails.filter((e) => e.category === "subscription").length,
          notifications: emails.filter((e) => e.category === "notification").length,
          oldUnread: emails.filter((e) => e.category === "old_unread").length,
          duplicateSender: emails.filter((e) => e.category === "duplicate_sender").length,
          important: emails.filter((e) => e.category === "important").length,
          cleanable: emails.filter((e) => e.score >= 60).length,
        }
      : generateDemoStats(emails);

    // Top senders
    const topSenders = accessToken
      ? (() => {
          const senderMap = new Map<string, { name: string; count: number; email: string }>();
          for (const e of emails) {
            const existing = senderMap.get(e.fromEmail);
            if (existing) {
              existing.count++;
            } else {
              senderMap.set(e.fromEmail, { name: e.from, count: 1, email: e.fromEmail });
            }
          }
          return Array.from(senderMap.values())
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);
        })()
      : generateDemoTopSenders(emails);

    return NextResponse.json({ emails, stats, topSenders, nextPageToken });
  } catch (error: any) {
    console.error("Email fetch error:", error);

    // Fallback to demo data on any error
    try {
      const emails = generateDemoEmails();
      const stats = generateDemoStats(emails);
      const topSenders = generateDemoTopSenders(emails);
      return NextResponse.json({ emails, stats, topSenders });
    } catch {
      return NextResponse.json(
        { error: error.message || "Failed to fetch emails" },
        { status: 500 }
      );
    }
  }
}
