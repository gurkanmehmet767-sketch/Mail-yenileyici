import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { getGmailClient } from "@/lib/gmail";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const accessToken = (session as any)?.accessToken;

    if (!accessToken) {
      return NextResponse.json({ error: "Gmail erişim izni yok. Google ile giriş yapmanız gerekiyor." }, { status: 401 });
    }

    const { unsubscribeUrl, unsubscribeEmail, fromEmail } = await req.json();

    if (!unsubscribeUrl && !unsubscribeEmail) {
      return NextResponse.json({ error: "No unsubscribe method found" }, { status: 400 });
    }

    let successMessage = "";

    // Prefer HTTP POST/GET if URL is available
    if (unsubscribeUrl) {
      try {
        const res = await fetch(unsubscribeUrl, { method: "POST" });
        if (!res.ok) {
          // Fallback to GET
          await fetch(unsubscribeUrl, { method: "GET" });
        }
        successMessage = "HTTP üzerinden başarıyla abonelikten çıkıldı.";
      } catch (err) {
        console.warn("HTTP Unsubscribe failed:", err);
        // If HTTP fails, try email if available
        if (!unsubscribeEmail) throw err;
      }
    }

    // Fallback to Email (mailto)
    if (unsubscribeEmail && !successMessage) {
      const gmail = getGmailClient(accessToken);
      const emailContent = [
        `To: ${unsubscribeEmail}`,
        `Subject: Unsubscribe`,
        `Content-Type: text/plain; charset=utf-8`,
        ``,
        `Please unsubscribe me from this list.`,
      ].join("\r\n");

      const encodedEmail = Buffer.from(emailContent).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

      await gmail.users.messages.send({
        userId: "me",
        requestBody: {
          raw: encodedEmail,
        },
      });
      successMessage = "E-posta gönderilerek abonelikten çıkıldı.";
    }

    return NextResponse.json({ success: true, message: successMessage });
  } catch (error: any) {
    console.error("Unsubscribe error:", error);
    return NextResponse.json(
      { error: "Abonelikten çıkma başarısız", details: error.message },
      { status: 500 }
    );
  }
}
