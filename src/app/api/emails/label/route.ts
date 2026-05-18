import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { getGmailClient } from "@/lib/gmail";
import { authOptions } from "@/lib/auth";

// Supported label actions: add or remove
// labelId: "STARRED" | "IMPORTANT" | custom label ID
export async function POST(req: NextRequest) {
  try {
    const { messageIds, labelId, action } = await req.json();
    // action: "add" | "remove"

    if (!messageIds?.length || !labelId) {
      return NextResponse.json({ error: "Missing messageIds or labelId" }, { status: 400 });
    }

    // Demo mode
    if (messageIds[0]?.startsWith("demo-")) {
      await new Promise((r) => setTimeout(r, 300));
      return NextResponse.json({ success: messageIds.length, failed: 0, labelId });
    }

    const session = await getServerSession(authOptions);
    const accessToken = (session as any)?.accessToken;
    if (!accessToken) return NextResponse.json({ error: "No access token" }, { status: 401 });

    const gmail = getGmailClient(accessToken);
    const addLabelIds = action === "add" ? [labelId] : [];
    const removeLabelIds = action === "remove" ? [labelId] : [];

    // batchModify supports up to 1000 messages
    await gmail.users.messages.batchModify({
      userId: "me",
      requestBody: { ids: messageIds, addLabelIds, removeLabelIds },
    });

    return NextResponse.json({ success: messageIds.length, failed: 0, labelId });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// GET: list user's Gmail labels
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const accessToken = (session as any)?.accessToken;
    if (!accessToken) {
      // Demo mode: return default labels
      return NextResponse.json({
        labels: [
          { id: "STARRED", name: "⭐ Yıldızlı" },
          { id: "IMPORTANT", name: "🔴 Önemli" },
          { id: "CATEGORY_PERSONAL", name: "👤 Kişisel" },
          { id: "CATEGORY_PROMOTIONS", name: "📢 Promosyonlar" },
        ]
      });
    }

    const gmail = getGmailClient(accessToken);
    const res = await gmail.users.labels.list({ userId: "me" });
    const labels = (res.data.labels || [])
      .filter(l => l.type === "user" || ["STARRED","IMPORTANT"].includes(l.id || ""))
      .map(l => ({ id: l.id, name: l.name }));

    return NextResponse.json({ labels });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
