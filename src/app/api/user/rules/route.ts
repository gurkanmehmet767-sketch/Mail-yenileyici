import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ rules: [] });
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      include: { smartRules: true },
    });

    if (!user) return NextResponse.json({ rules: [] });

    return NextResponse.json({
      rules: user.smartRules.map((r) => ({
        id: r.id,
        name: r.name,
        type: r.type,
        isActive: r.isActive,
        senderEmail: r.senderEmail,
        category: r.category,
      })),
    });
  } catch (error: any) {
    console.error("Rules GET error:", error);
    return NextResponse.json({ rules: [] });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const body = await req.json();

    if (body.action === "toggle") {
      const existing = await prisma.smartRule.findFirst({
        where: { userId: user.id, name: body.ruleId },
      });

      if (existing) {
        await prisma.smartRule.update({
          where: { id: existing.id },
          data: { isActive: !existing.isActive },
        });
      } else {
        await prisma.smartRule.create({
          data: {
            userId: user.id,
            name: body.ruleId,
            type: body.type || "auto_clean",
            isActive: true,
            senderEmail: body.senderEmail || null,
            category: body.category || null,
          },
        });
      }
      return NextResponse.json({ success: true });
    }

    if (body.action === "delete") {
      await prisma.smartRule.deleteMany({
        where: { userId: user.id, name: body.ruleId },
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("Rules POST error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
