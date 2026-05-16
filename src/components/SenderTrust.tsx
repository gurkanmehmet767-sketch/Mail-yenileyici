"use client";

interface SenderTrustProps {
  emails: any[];
}

interface TrustInfo {
  email: string;
  name: string;
  count: number;
  trustScore: number;
  trustLevel: "high" | "medium" | "low" | "suspicious";
  reasons: string[];
  hasUnsubscribe: boolean;
  isPromotion: boolean;
}

export function SenderTrust({ emails }: SenderTrustProps) {
  // Analyze senders
  const senderMap = new Map<string, TrustInfo>();

  for (const e of emails) {
    const existing = senderMap.get(e.fromEmail);
    if (existing) {
      existing.count++;
      if (e.hasUnsubscribe) existing.hasUnsubscribe = true;
      if (e.category === "promotion") existing.isPromotion = true;
    } else {
      senderMap.set(e.fromEmail, {
        email: e.fromEmail,
        name: e.from,
        count: 1,
        trustScore: 0,
        trustLevel: "medium",
        reasons: [],
        hasUnsubscribe: e.hasUnsubscribe,
        isPromotion: e.category === "promotion",
      });
    }
  }

  // Calculate trust scores
  const senders = Array.from(senderMap.values()).map((s) => {
    let score = 50;
    const reasons: string[] = [];

    // Known domains boost trust
    const domain = s.email.split("@")[1] || "";
    const trustedDomains = ["google.com", "microsoft.com", "apple.com", "github.com", "amazon.com"];
    if (trustedDomains.some((d) => domain.includes(d))) {
      score += 25;
      reasons.push("Güvenilir domain");
    }

    // Too many emails lower trust
    if (s.count > 10) { score -= 15; reasons.push("Çok fazla mail gönderiyor"); }
    else if (s.count > 5) { score -= 5; reasons.push("Sık gönderici"); }

    // Promotion flag
    if (s.isPromotion) { score -= 20; reasons.push("Promosyon içerik"); }

    // Has unsubscribe = likely newsletter
    if (s.hasUnsubscribe) { score -= 10; reasons.push("Toplu gönderim"); }

    // No-reply addresses
    if (s.email.includes("noreply") || s.email.includes("no-reply") || s.email.includes("mailer")) {
      score -= 15;
      reasons.push("Otomatik gönderici");
    }

    // Suspicious patterns
    const suspiciousPatterns = ["click", "offer", "win", "prize", "urgent"];
    if (suspiciousPatterns.some((p) => s.email.includes(p) || s.name.toLowerCase().includes(p))) {
      score -= 25;
      reasons.push("Şüpheli anahtar kelime");
    }

    score = Math.max(0, Math.min(100, score));

    let trustLevel: TrustInfo["trustLevel"] = "medium";
    if (score >= 70) trustLevel = "high";
    else if (score >= 40) trustLevel = "medium";
    else if (score >= 20) trustLevel = "low";
    else trustLevel = "suspicious";

    if (reasons.length === 0) reasons.push("Standart gönderici");

    return { ...s, trustScore: score, trustLevel, reasons };
  });

  senders.sort((a, b) => a.trustScore - b.trustScore);

  const suspicious = senders.filter((s) => s.trustLevel === "suspicious");
  const low = senders.filter((s) => s.trustLevel === "low");
  const medium = senders.filter((s) => s.trustLevel === "medium");
  const high = senders.filter((s) => s.trustLevel === "high");

  const trustColors = {
    high: "#51cf66",
    medium: "#ffd43b",
    low: "#ff922b",
    suspicious: "#ff6b6b",
  };

  const trustLabels = {
    high: "Güvenilir",
    medium: "Normal",
    low: "Düşük Güven",
    suspicious: "Şüpheli",
  };

  return (
    <div className="trust-panel">
      <h3 className="report-title">🛡️ Gönderici Güven Analizi</h3>
      <p className="trust-summary">
        {suspicious.length > 0 && (
          <span className="trust-badge suspicious">⚠️ {suspicious.length} şüpheli</span>
        )}
        <span className="trust-badge low">🔶 {low.length} düşük</span>
        <span className="trust-badge medium">🟡 {medium.length} normal</span>
        <span className="trust-badge high">🟢 {high.length} güvenilir</span>
      </p>

      <div className="trust-list">
        {senders.slice(0, 15).map((sender) => (
          <div key={sender.email} className={`trust-item ${sender.trustLevel}`}>
            <div className="trust-avatar" style={{ borderColor: trustColors[sender.trustLevel] }}>
              {sender.name[0]?.toUpperCase() || "?"}
            </div>
            <div className="trust-info">
              <div className="trust-name">{sender.name}</div>
              <div className="trust-email">{sender.email}</div>
              <div className="trust-reasons">
                {sender.reasons.map((r, i) => (
                  <span key={i} className="trust-reason">{r}</span>
                ))}
              </div>
            </div>
            <div className="trust-score-section">
              <div
                className="trust-score-circle"
                style={{
                  background: `conic-gradient(${trustColors[sender.trustLevel]} ${sender.trustScore * 3.6}deg, rgba(255,255,255,0.05) 0deg)`,
                }}
              >
                <span>{sender.trustScore}</span>
              </div>
              <span className="trust-level" style={{ color: trustColors[sender.trustLevel] }}>
                {trustLabels[sender.trustLevel]}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
