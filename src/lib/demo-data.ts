// Demo data for testing the application without Gmail API credentials
import type { EmailMessage } from "@/lib/gmail";

const DEMO_SENDERS = [
  { name: "Trendyol", email: "info@trendyol.com", type: "promotion" },
  { name: "Hepsiburada", email: "kampanya@hepsiburada.com", type: "promotion" },
  { name: "N11", email: "firsat@n11.com", type: "promotion" },
  { name: "Amazon Türkiye", email: "store-news@amazon.com.tr", type: "promotion" },
  { name: "GittiGidiyor", email: "bilgi@gittigidiyor.com", type: "promotion" },
  { name: "Getir", email: "noreply@getir.com", type: "promotion" },
  { name: "Yemeksepeti", email: "kampanya@yemeksepeti.com", type: "promotion" },
  { name: "Facebook", email: "notification@facebookmail.com", type: "social" },
  { name: "LinkedIn", email: "messages-noreply@linkedin.com", type: "social" },
  { name: "Twitter", email: "notify@twitter.com", type: "social" },
  { name: "Instagram", email: "no-reply@mail.instagram.com", type: "social" },
  { name: "YouTube", email: "noreply@youtube.com", type: "social" },
  { name: "Medium Daily Digest", email: "noreply@medium.com", type: "subscription" },
  { name: "Substack Newsletter", email: "newsletter@substack.com", type: "subscription" },
  { name: "HackerNews Digest", email: "hn@hackernewsletter.com", type: "subscription" },
  { name: "Dev.to Weekly", email: "digest@dev.to", type: "subscription" },
  { name: "TechCrunch", email: "newsletters@techcrunch.com", type: "subscription" },
  { name: "GitHub", email: "notifications@github.com", type: "notification" },
  { name: "Google Security", email: "no-reply@accounts.google.com", type: "notification" },
  { name: "Apple", email: "noreply@email.apple.com", type: "notification" },
  { name: "Slack", email: "notification@slack.com", type: "notification" },
  { name: "Zoom", email: "no-reply@zoom.us", type: "notification" },
  { name: "Netflix", email: "info@mailer.netflix.com", type: "subscription" },
  { name: "Spotify", email: "no-reply@spotify.com", type: "subscription" },
  { name: "Steam", email: "noreply@steampowered.com", type: "promotion" },
  { name: "Udemy", email: "no-reply@e.udemymail.com", type: "promotion" },
  { name: "Coursera", email: "no-reply@m.coursera.org", type: "promotion" },
  { name: "Ahmet Yılmaz", email: "ahmet.yilmaz@gmail.com", type: "important" },
  { name: "Mehmet Demir", email: "mehmet.demir@outlook.com", type: "important" },
  { name: "İş Bankası", email: "bilgi@isbank.com.tr", type: "notification" },
  { name: "Turkcell", email: "bilgi@turkcell.com.tr", type: "promotion" },
  { name: "Vodafone", email: "kampanya@vodafone.com.tr", type: "promotion" },
  { name: "PTT Kargo", email: "bilgi@ptt.gov.tr", type: "notification" },
  { name: "Migros", email: "firsat@migros.com.tr", type: "promotion" },
  { name: "BIM", email: "kampanya@bim.com.tr", type: "promotion" },
];

const PROMO_SUBJECTS = [
  "🔥 Son 24 saat! %70'e varan indirimler",
  "Özel kampanya: Ücretsiz kargo fırsatı",
  "Bu fırsatı kaçırmayın! Sepetinizde ürünler bekliyor",
  "Flash sale başladı - Sınırlı stok!",
  "Hafta sonu indirimi: Tüm kategorilerde %50",
  "Size özel kupon kodunuz hazır 🎁",
  "Yeni sezon ürünleri geldi!",
  "Süper Cuma indirimleri başladı",
  "Üyelere özel: 100 TL değerinde kupon",
  "Bugüne özel fırsatlar sizi bekliyor",
  "Son 3 gün! Büyük tasfiye satışı",
  "Yılbaşı kampanyası: Herkese hediye",
  "Teknoloji ürünlerinde dev indirim",
  "Moda haftası: Seçili ürünlerde ekstra %30",
];

const SOCIAL_SUBJECTS = [
  "Arkadaşınız yeni bir fotoğraf paylaştı",
  "3 yeni bağlantı isteğiniz var",
  "Gönderinize 5 yeni beğeni geldi",
  "Bugünkü öneriler: Sizi ilgilendirebilecek kişiler",
  "Yeni bir mesajınız var",
  "Hikayenizi 24 kişi gördü",
  "Bu hafta profilinizi 47 kişi ziyaret etti",
  "Yeni bir yorum: 'Harika paylaşım!'",
];

const SUB_SUBJECTS = [
  "Haftalık bülten: Bu haftanın en iyi yazıları",
  "Günlük özet: Kaçırdıklarınız",
  "Bu ayki en çok okunan 10 makale",
  "Yeni yayın: 'AI'ın Geleceği' başlıklı yazı",
  "Developer haberleri: React 19 çıktı!",
  "Film önerileri: Bu hafta izlemeniz gereken 5 film",
  "Müzik Radar: Size özel haftalık playlist",
  "Yeni bölüm eklendi: Sevdiğiniz dizinin devamı",
];

const NOTIF_SUBJECTS = [
  "Güvenlik uyarısı: Yeni cihazdan giriş yapıldı",
  "Şifreniz başarıyla değiştirildi",
  "Pull request #142 merged edildi",
  "Yeni issue: Bug fix gerekli",
  "Toplantı hatırlatması: Yarın 14:00",
  "Ödeme onayı: Faturanız oluşturuldu",
  "Kargonuz yola çıktı - Takip numarası: TR123456",
  "Hesap bildirimi: Aylık ektre hazır",
];

const IMPORTANT_SUBJECTS = [
  "Re: Proje toplantısı hakkında",
  "Yarınki sunum dosyası ekte",
  "Maaş bordronuz hazır",
  "Sözleşme revizyonu - Lütfen inceleyin",
  "Acil: Sunucu bakımı hakkında",
];

function randomDate(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * daysAgo));
  d.setHours(Math.floor(Math.random() * 24));
  d.setMinutes(Math.floor(Math.random() * 60));
  return d.toISOString();
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateDemoEmails(): EmailMessage[] {
  const emails: EmailMessage[] = [];
  let id = 1;

  // Generate promotions (many)
  for (let i = 0; i < 45; i++) {
    const sender = pickRandom(DEMO_SENDERS.filter((s) => s.type === "promotion"));
    emails.push({
      id: `demo-${id++}`,
      threadId: `thread-${id}`,
      from: sender.name,
      fromEmail: sender.email,
      subject: pickRandom(PROMO_SUBJECTS),
      snippet: "Bu fırsatları kaçırmayın...",
      date: randomDate(60),
      labels: ["CATEGORY_PROMOTIONS", "UNREAD"],
      isRead: Math.random() > 0.7,
      hasUnsubscribe: true,
      category: "promotion",
      score: 70 + Math.floor(Math.random() * 25),
    });
  }

  // Social
  for (let i = 0; i < 18; i++) {
    const sender = pickRandom(DEMO_SENDERS.filter((s) => s.type === "social"));
    emails.push({
      id: `demo-${id++}`,
      threadId: `thread-${id}`,
      from: sender.name,
      fromEmail: sender.email,
      subject: pickRandom(SOCIAL_SUBJECTS),
      snippet: "Yeni bildirimleriniz var...",
      date: randomDate(30),
      labels: ["CATEGORY_SOCIAL", "UNREAD"],
      isRead: Math.random() > 0.5,
      hasUnsubscribe: true,
      category: "social",
      score: 55 + Math.floor(Math.random() * 30),
    });
  }

  // Subscriptions
  for (let i = 0; i < 22; i++) {
    const sender = pickRandom(DEMO_SENDERS.filter((s) => s.type === "subscription"));
    emails.push({
      id: `demo-${id++}`,
      threadId: `thread-${id}`,
      from: sender.name,
      fromEmail: sender.email,
      subject: pickRandom(SUB_SUBJECTS),
      snippet: "Bu haftanın özeti...",
      date: randomDate(45),
      labels: ["UNREAD"],
      isRead: Math.random() > 0.6,
      hasUnsubscribe: true,
      category: "subscription",
      score: 50 + Math.floor(Math.random() * 30),
    });
  }

  // Notifications
  for (let i = 0; i < 15; i++) {
    const sender = pickRandom(DEMO_SENDERS.filter((s) => s.type === "notification"));
    emails.push({
      id: `demo-${id++}`,
      threadId: `thread-${id}`,
      from: sender.name,
      fromEmail: sender.email,
      subject: pickRandom(NOTIF_SUBJECTS),
      snippet: "Bildirim detayları...",
      date: randomDate(20),
      labels: [],
      isRead: Math.random() > 0.4,
      hasUnsubscribe: false,
      category: "notification",
      score: 30 + Math.floor(Math.random() * 35),
    });
  }

  // Old unread
  for (let i = 0; i < 12; i++) {
    const sender = pickRandom(DEMO_SENDERS);
    emails.push({
      id: `demo-${id++}`,
      threadId: `thread-${id}`,
      from: sender.name,
      fromEmail: sender.email,
      subject: pickRandom([...PROMO_SUBJECTS, ...SUB_SUBJECTS]),
      snippet: "Eski mesaj...",
      date: randomDate(120),
      labels: ["UNREAD"],
      isRead: false,
      hasUnsubscribe: Math.random() > 0.5,
      category: "old_unread",
      score: 55 + Math.floor(Math.random() * 30),
    });
  }

  // Duplicate senders
  const dupSender = DEMO_SENDERS[0]; // Trendyol
  for (let i = 0; i < 8; i++) {
    emails.push({
      id: `demo-${id++}`,
      threadId: `thread-${id}`,
      from: dupSender.name,
      fromEmail: dupSender.email,
      subject: pickRandom(PROMO_SUBJECTS),
      snippet: "Yeni kampanya...",
      date: randomDate(14),
      labels: ["CATEGORY_PROMOTIONS"],
      isRead: Math.random() > 0.5,
      hasUnsubscribe: true,
      category: "duplicate_sender",
      score: 65 + Math.floor(Math.random() * 25),
    });
  }

  // Important
  for (let i = 0; i < 8; i++) {
    const sender = pickRandom(DEMO_SENDERS.filter((s) => s.type === "important"));
    emails.push({
      id: `demo-${id++}`,
      threadId: `thread-${id}`,
      from: sender.name,
      fromEmail: sender.email,
      subject: pickRandom(IMPORTANT_SUBJECTS),
      snippet: "Merhaba, bu konu hakkında...",
      date: randomDate(10),
      labels: ["IMPORTANT"],
      isRead: true,
      hasUnsubscribe: false,
      category: "important",
      score: 5 + Math.floor(Math.random() * 15),
    });
  }

  return emails.sort((a, b) => b.score - a.score);
}

export function generateDemoStats(emails: EmailMessage[]) {
  return {
    total: emails.length,
    promotions: emails.filter((e) => e.category === "promotion").length,
    social: emails.filter((e) => e.category === "social").length,
    subscriptions: emails.filter((e) => e.category === "subscription").length,
    notifications: emails.filter((e) => e.category === "notification").length,
    oldUnread: emails.filter((e) => e.category === "old_unread").length,
    duplicateSender: emails.filter((e) => e.category === "duplicate_sender").length,
    important: emails.filter((e) => e.category === "important").length,
    cleanable: emails.filter((e) => e.score >= 60).length,
  };
}

export function generateDemoTopSenders(emails: EmailMessage[]) {
  const senderMap = new Map<string, { name: string; count: number; email: string }>();
  for (const e of emails) {
    const existing = senderMap.get(e.fromEmail);
    if (existing) {
      existing.count++;
    } else {
      senderMap.set(e.fromEmail, { name: e.from, count: 1, email: e.fromEmail });
    }
  }
  return Array.from(senderMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
}
