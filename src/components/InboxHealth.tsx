"use client";

import { useMemo } from "react";

interface HealthProps {
  stats: {
    total: number;
    promotions: number;
    social: number;
    subscriptions: number;
    notifications: number;
    oldUnread: number;
    duplicateSender: number;
    important: number;
    cleanable: number;
  };
  emails: any[];
  totalTimeSaved: number;
  totalCleaned: number;
}

export function InboxHealth({ stats, emails, totalTimeSaved, totalCleaned }: HealthProps) {
  const health = useMemo(() => {
    const total = stats.total || 1;

    const cleanliness = Math.round((1 - stats.cleanable / total) * 100);
    const freshness = Math.round((1 - stats.oldUnread / total) * 100);
    const security = Math.round(Math.max(0, (1 - stats.duplicateSender * 2 / total) * 100));
    const organization = Math.round(Math.min(100, 100 - (stats.promotions + stats.social) / total * 60));

    const overall = Math.round(cleanliness * 0.35 + organization * 0.2 + freshness * 0.25 + security * 0.2);

    let status: "excellent" | "good" | "fair" | "poor" = "good";
    if (overall >= 80) status = "excellent";
    else if (overall >= 60) status = "good";
    else if (overall >= 40) status = "fair";
    else status = "poor";

    const tips: string[] = [];
    if (stats.cleanable / total > 0.3) tips.push("Temizlenebilir mail oranı yüksek, toplu temizlik yapın");
    if (stats.oldUnread / total > 0.1) tips.push("Eski okunmamış mailler birikmiş, gözden geçirin");
    if (stats.duplicateSender / total > 0.1) tips.push("Tekrarlayan göndericiler var, abonelikten çıkın");
    if (stats.promotions > total * 0.3) tips.push("Promosyon mailleri çok fazla, filtreleme önerilir");
    if (tips.length === 0) tips.push("Gelen kutunuz iyi durumda! 🎉");

    // Noisy senders
    const senderCounts = new Map<string, { name: string; email: string; count: number }>();
    for (const e of emails) {
      const existing = senderCounts.get(e.fromEmail);
      if (existing) existing.count++;
      else senderCounts.set(e.fromEmail, { name: e.from, email: e.fromEmail, count: 1 });
    }
    const noisySenders = Array.from(senderCounts.values())
      .filter((s) => s.count >= 3)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return { overall, cleanliness, freshness, security, organization, status, tips, noisySenders };
  }, [stats, emails]);

  const statusConfig = {
    excellent: { label: "Mükemmel", color: "#51cf66", emoji: "🌟" },
    good: { label: "İyi", color: "#339af0", emoji: "👍" },
    fair: { label: "Orta", color: "#ffd43b", emoji: "⚠️" },
    poor: { label: "Kötü", color: "#ff6b6b", emoji: "🚨" },
  };

  const factors = [
    { label: "Temizlik", value: health.cleanliness, icon: "🧹" },
    { label: "Tazelik", value: health.freshness, icon: "🌿" },
    { label: "Güvenlik", value: health.security, icon: "🔒" },
    { label: "Düzen", value: health.organization, icon: "📂" },
  ];

  const cfg = statusConfig[health.status];

  return (
    <div className="health-panel">
      <h3 className="report-title">🏥 Gelen Kutusu Sağlık Skoru</h3>

      <div className="health-top">
        <div className="health-gauge">
          <svg viewBox="0 0 120 120" className="health-ring">
            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="10" />
            <circle
              cx="60" cy="60" r="52" fill="none"
              stroke={cfg.color}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${health.overall * 3.27} 327`}
              transform="rotate(-90 60 60)"
              style={{ transition: "stroke-dasharray 1s ease" }}
            />
          </svg>
          <div className="health-score-text">
            <span className="health-score-num" style={{ color: cfg.color }}>{health.overall}</span>
            <span className="health-score-max">/ 100</span>
          </div>
        </div>
        <div className="health-status">
          <span className="health-status-emoji">{cfg.emoji}</span>
          <span className="health-status-label" style={{ color: cfg.color }}>{cfg.label}</span>
        </div>
      </div>

      <div className="health-factors">
        {factors.map((f) => (
          <div key={f.label} className="health-factor">
            <div className="health-factor-header">
              <span>{f.icon} {f.label}</span>
              <span className="health-factor-val">{f.value}%</span>
            </div>
            <div className="health-factor-bar">
              <div
                className="health-factor-fill"
                style={{
                  width: `${f.value}%`,
                  background: f.value >= 70 ? "#51cf66" : f.value >= 40 ? "#ffd43b" : "#ff6b6b",
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Time Saved Summary */}
      <div className="health-saved">
        <div className="health-saved-item">
          <span className="health-saved-icon">⏰</span>
          <div>
            <div className="health-saved-value">{totalTimeSaved} dk</div>
            <div className="health-saved-label">Toplam Tasarruf</div>
          </div>
        </div>
        <div className="health-saved-item">
          <span className="health-saved-icon">🗑️</span>
          <div>
            <div className="health-saved-value">{totalCleaned}</div>
            <div className="health-saved-label">Temizlenen Mail</div>
          </div>
        </div>
      </div>

      {/* Noisy Senders */}
      {health.noisySenders.length > 0 && (
        <div className="health-noisy">
          <h4 className="health-noisy-title">🔔 En Gürültülü Göndericiler</h4>
          {health.noisySenders.map((s, i) => (
            <div key={s.email} className="health-noisy-item">
              <span className="health-noisy-rank">#{i + 1}</span>
              <div className="health-noisy-info">
                <span className="health-noisy-name">{s.name}</span>
                <span className="health-noisy-email">{s.email}</span>
              </div>
              <span className="health-noisy-count">{s.count} mail</span>
            </div>
          ))}
        </div>
      )}

      {/* Tips */}
      <div className="health-tips">
        <h4 className="health-tips-title">💡 Öneriler</h4>
        {health.tips.map((tip, i) => (
          <div key={i} className="health-tip">{tip}</div>
        ))}
      </div>
    </div>
  );
}
