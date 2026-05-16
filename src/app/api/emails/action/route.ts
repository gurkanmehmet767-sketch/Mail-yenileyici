import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { trashEmails, untrashEmails } from "@/lib/gmail";
import { authOptions } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { messageIds, action } = await req.json();

    if (!messageIds || !Array.isArray(messageIds) || messageIds.length === 0) {
      return NextResponse.json({ error: "No message IDs provided" }, { status: 400 });
    }

    // Check if demo mode (IDs starting with "demo-")
    const isDemo = messageIds[0]?.startsWith("demo-");

    if (isDemo) {
      // Simulate action for demo data
      await new Promise((resolve) => setTimeout(resolve, 500)); // Simulate delay
      return NextResponse.json({
        message: action === "trash"
          ? `${messageIds.length} mail silindi`
          : `${messageIds.length} mail geri alındı`,
        success: messageIds.length,
        failed: 0,
        trashedIds: action === "trash" ? messageIds : undefined,
      });
    }

    // Real Gmail API mode
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const accessToken = (session as any).accessToken;
    if (!accessToken) {
      return NextResponse.json({ error: "No access token" }, { status: 401 });
    }

    if (action === "trash") {
      const result = await trashEmails(accessToken, messageIds);
      return NextResponse.json({
        message: `${result.success} mail silindi, ${result.failed} başarısız`,
        ...result,
        trashedIds: messageIds,
      });
    } else if (action === "untrash") {
      const result = await untrashEmails(accessToken, messageIds);
      return NextResponse.json({
        message: `${result.success} mail geri alındı`,
        ...result,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("Email action error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to perform action" },
      { status: 500 }
    );
  }
}
