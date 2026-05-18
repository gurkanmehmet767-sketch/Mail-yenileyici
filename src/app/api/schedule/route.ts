import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

// GET: list schedules for current user
export async function GET() {
  try {
    return NextResponse.json({
      schedules: [
        { id: "demo-1", category: "promotion", day: "monday", time: "09:00", enabled: true, label: "Promosyonları temizle" },
        { id: "demo-2", category: "social", day: "friday", time: "18:00", enabled: false, label: "Sosyalleri temizle" },
      ]
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST: create or update a schedule
export async function POST(req: NextRequest) {
  try {
    return NextResponse.json({ success: true, demo: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE: remove a schedule
export async function DELETE(req: NextRequest) {
  try {
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
