import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ rules: [] });
    }
    // No database - return empty rules
    return NextResponse.json({ rules: [] });
  } catch (error: any) {
    console.error("Rules GET error:", error);
    return NextResponse.json({ rules: [] });
  }
}

export async function POST() {
  try {
    // No database - acknowledge but don't persist
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Rules POST error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
