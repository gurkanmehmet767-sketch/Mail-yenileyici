import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ actionHistory: [], mutedSenders: [] });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: {
        actionHistory: { orderBy: { timestamp: "desc" }, take: 100 },
        mutedSenders: true,
      },
    });

    if (!user) return NextResponse.json({ actionHistory: [], mutedSenders: [] });

    return NextResponse.json({
      actionHistory: user.actionHistory,
      mutedSenders: user.mutedSenders.map(m => m.email),
    });
  } catch (error: any) {
    console.error("Preferences GET error:", error);
    return NextResponse.json({ actionHistory: [], mutedSenders: [] });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    if (body.type === "mute_sender") {
      await prisma.mutedSender.upsert({
        where: { userId_email: { userId: user.id, email: body.email } },
        update: {},
        create: { userId: user.id, email: body.email },
      });
    } else if (body.type === "unmute_sender") {
      await prisma.mutedSender.deleteMany({
        where: { userId: user.id, email: body.email },
      });
    } else if (body.type === "add_action") {
      const record = body.record;
      await prisma.actionHistory.create({
        data: {
          id: record.id,
          userId: user.id,
          type: record.type,
          emailCount: record.emailCount,
          emailIds: JSON.stringify(record.emailIds),
          categories: JSON.stringify(record.categories),
          status: record.status,
          storageMB: parseFloat(record.storageMB),
          timeSavedMin: record.timeSavedMin,
        },
      });
    } else if (body.type === "update_action_status") {
      await prisma.actionHistory.update({
        where: { id: body.recordId },
        data: { status: body.status },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Preferences POST error:", error);
    return NextResponse.json({ error: "Failed to update preferences" }, { status: 500 });
  }
}
