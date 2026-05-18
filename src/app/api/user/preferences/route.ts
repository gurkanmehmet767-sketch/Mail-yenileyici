import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ actionHistory: [], mutedSenders: [] });
    }
    // No database - return empty preferences
    return NextResponse.json({ actionHistory: [], mutedSenders: [] });
  } catch (error: any) {
    console.error("Preferences GET error:", error);
    return NextResponse.json({ actionHistory: [], mutedSenders: [] });
  }
}

export async function POST() {
  try {
    // No database - acknowledge but don't persist
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Preferences POST error:", error);
    return NextResponse.json({ error: "Failed to update preferences" }, { status: 500 });
  }
}
