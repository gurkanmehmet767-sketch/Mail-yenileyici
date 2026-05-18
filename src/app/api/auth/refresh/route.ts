import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Token refresh requires Google OAuth - not available in demo mode
    const accessToken = (session as any).accessToken;
    if (!accessToken) {
      return NextResponse.json({ error: "No access token available" }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      accessToken,
      expiresAt: Date.now() + 3600 * 1000,
    });
  } catch (error: any) {
    console.error("Token refresh error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
