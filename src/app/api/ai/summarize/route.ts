import { GoogleGenerativeAI } from "@google/generative-ai";
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { email } = await req.json();
    if (!email || !email.from || !email.snippet) {
      return NextResponse.json({ error: "Missing email data" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Fallback response if no API key is provided
      return NextResponse.json({
        summary: `API Anahtarı eksik. Lütfen .env.local dosyasına GEMINI_API_KEY ekleyin.`,
        priority: "medium",
        actionSuggestion: "Ayarları kontrol et",
        sentiment: "neutral"
      });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
Aşağıdaki e-posta detaylarını incele ve Türkçe olarak kısa bir özet çıkar.
Gönderen: ${email.from}
Konu: ${email.subject || "(Konu yok)"}
Kategori: ${email.category}
İçerik Özeti: ${email.snippet}

Lütfen yanıtını aşağıdaki formatta saf JSON olarak ver:
{
  "summary": "Mailin 1-2 cümlelik kısa ve öz net özeti.",
  "priority": "critical" | "high" | "medium" | "low",
  "actionSuggestion": "Kullanıcıya bu maille ne yapması gerektiğine dair 3-5 kelimelik çok kısa tavsiye (örn: Hemen yanıtla, Silinebilir, Daha sonra oku vb.)",
  "sentiment": "positive" | "neutral" | "negative" | "urgent"
}

Formatı kesinlikle bozma, sadece geçerli bir JSON döndür.
`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    
    // Extract JSON from markdown code block if present
    const jsonMatch = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/) || text.match(/(\{[\s\S]*?\})/);
    let parsedData;
    
    if (jsonMatch && jsonMatch[1]) {
      parsedData = JSON.parse(jsonMatch[1]);
    } else {
      parsedData = JSON.parse(text);
    }

    return NextResponse.json(parsedData);
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    return NextResponse.json({ 
      error: "Yapay zeka özeti oluşturulamadı", 
      details: error.message 
    }, { status: 500 });
  }
}
