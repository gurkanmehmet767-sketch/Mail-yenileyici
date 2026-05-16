import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { getGmailClient } from "@/lib/gmail";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { messageIds } = await req.json();

    if (!messageIds?.length) {
      return NextResponse.json({ error: "No message IDs" }, { status: 400 });
    }

    // Demo mode
    if (messageIds[0]?.startsWith("demo-")) {
      await new Promise((r) => setTimeout(r, 300));
      return NextResponse.json({ success: messageIds.length, failed: 0 });
    }

    const session = await getServerSession(authOptions);
    const accessToken = (session as any)?.accessToken;
    if (!accessToken) return NextResponse.json({ error: "No access token" }, { status: 401 });

    const gmail = getGmailClient(accessToken);
    let success = 0, failed = 0;

    for (let i = 0; i < messageIds.length; i += 10) {
      const batch = messageIds.slice(i, i + 10);
      const results = await Promise.all(
        batch.map((id: string) =>
          gmail.users.messages
            .modify({ userId: "me", id, requestBody: { removeLabelIds: ["UNREAD"] } })
            .then(() => true).catch(() => false)
        )
      );
      success += results.filter(Boolean).length;
      failed += results.filter((r) => !r).length;
    }

    return NextResponse.json({ success, failed });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
