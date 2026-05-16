"use client";

import { useMemo } from "react";

interface SimulationEmail {
  id: string;
  from: string;
  fromEmail: string;
  subject: string;
  category: string;
  score: number;
  date: string;
  hasUnsubscribe: boolean;
}

interface SimulationModalProps {
  emails: SimulationEmail[];
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}

const CATEGORY_LABELS: Record<string, string> = {
  promotion: "Promosyon",
  social: "Sosyal",
  subscription: "Abonelik",
  notification: "Bildirim",
  old_unread: "Eski Okunmamış",
  duplicate_sender: "Tekrarlanan",
  important: "Önemli",
  unknown: "Diğer",
};

const CATEGORY_ICONS: Record<string, string> = {
  promotion: "📢",
  social: "💬",
  subscription: "📰",
  notification: "🔔",
  old_unread: "📭",
  duplicate_sender: "🔁",
  important: "⭐",
  unknown: "📧",
};

export function SimulationModal({ emails, onConfirm, onCancel, loading }: SimulationModalProps) {
  const analysis = useMemo(() => {
    const categories: Record<string, number> = {};
    let totalScore = 0;
    let automatedCount = 0;
    let importantCount = 0;
    let oldCount = 0;
    const now = Date.now();
    const thirtyDays = 30 * 24 * 60 * 60 * 1000;

    for (const e of emails) {
      categories[e.category] = (categories[e.category] || 0) + 1;
      totalScore += e.score;
      if (e.hasUnsubscribe || ["promotion", "social", "notification"].includes(e.category)) {
        automatedCount++;
      }
      if (e.category === "important") importantCount++;
      if (new Date(e.date).getTime() < now - thirtyDays) oldCount++;
    }

    const avgScore = emails.length > 0 ? totalScore / emails.length : 0;
    const automatedPct = emails.length > 0 ? Math.round((automatedCount / emails.length) * 100) : 0;
    const oldPct = emails.length > 0 ? Math.round((oldCount / emails.length) * 100) : 0;

    let riskLevel: "low" | "medium" | "high" = "low";
    let riskMessage = "";
    if (importantCount > 0) {
      riskLevel = "high";
      riskMessage = `⚠️ ${importantCount} önemli mail dahil! Lütfen dikkatli inceleyin.`;
    } else if (avgScore < 50) {
      riskLevel = "medium";
      riskMessage = "Bazı mailler düşük skora sahip, kontrol önerilir.";
    } else {
      riskLevel = "low";
      riskMessage = `${automatedPct}% otomatik/pazarlama maili. Kişisel mesaj tespit edilmedi.`;
    }

    const storageMB = ((emails.length * 75) / 1024).toFixed(1);
    const timeSavedMin = Math.round((emails.length * 18) / 60);

    const categoryBreakdown = Object.entries(categories)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, count]) => ({
        category: cat,
        label: CATEGORY_LABELS[cat] || cat,
        icon: CATEGORY_ICONS[cat] || "📧",
        count,
        pct: Math.round((count / emails.length) * 100),
      }));

    return { total: emails.length, categoryBreakdown, storageMB, timeSavedMin, automatedPct, oldPct, riskLevel, riskMessage, importantCount, avgScore: Math.round(avgScore) };
  }, [emails]);

  const riskColors = { low: "#51cf66", medium: "#ffd43b", high: "#ff6b6b" };
  const riskLabels = { low: "DÜŞÜK RİSK", medium: "ORTA RİSK", high: "YÜKSEK RİSK" };

  return (
    <div className="sim-overlay" onClick={onCancel}>
      <div className="sim-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sim-header">
          <div className="sim-header-icon">⚡</div>
          <div>
            <h2 className="sim-title">Aksiyon Simülasyonu</h2>
            <p className="sim-subtitle">İşlem öncesi önizleme</p>
          </div>
        </div>

        <div className="sim-body">
          <div className="sim-main-stat">
            <div className="sim-count">{analysis.total}</div>
            <div className="sim-count-label">mail silinecek</div>
          </div>

          <div className="sim-section">
            <h4 className="sim-section-title">📊 Kategori Dağılımı</h4>
            <div className="sim-categories">
              {analysis.categoryBreakdown.map((cat) => (
                <div key={cat.category} className="sim-cat-item">
                  <div className="sim-cat-left">
                    <span className="sim-cat-icon">{cat.icon}</span>
                    <span className="sim-cat-label">{cat.label}</span>
                  </div>
                  <div className="sim-cat-right">
                    <span className="sim-cat-count">{cat.count}</span>
                    <div className="sim-cat-bar">
                      <div className={`sim-cat-fill ${cat.category}`} style={{ width: `${cat.pct}%` }} />
                    </div>
                    <span className="sim-cat-pct">{cat.pct}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="sim-metrics">
            <div className="sim-metric">
              <div className="sim-metric-icon">💾</div>
              <div className="sim-metric-value">{analysis.storageMB} MB</div>
              <div className="sim-metric-label">Kazanılacak Alan</div>
            </div>
            <div className="sim-metric">
              <div className="sim-metric-icon">⏰</div>
              <div className="sim-metric-value">{analysis.timeSavedMin} dk</div>
              <div className="sim-metric-label">Tasarruf Süresi</div>
            </div>
            <div className="sim-metric">
              <div className="sim-metric-icon">📅</div>
              <div className="sim-metric-value">{analysis.oldPct}%</div>
              <div className="sim-metric-label">30+ Gün Eski</div>
            </div>
          </div>

          <div className={`sim-risk ${analysis.riskLevel}`}>
            <div className="sim-risk-header">
              <div className="sim-risk-dot" style={{ background: riskColors[analysis.riskLevel] }} />
              <span className="sim-risk-level" style={{ color: riskColors[analysis.riskLevel] }}>
                {riskLabels[analysis.riskLevel]}
              </span>
            </div>
            <p className="sim-risk-message">{analysis.riskMessage}</p>
          </div>
        </div>

        <div className="sim-footer">
          <button className="sim-btn cancel" onClick={onCancel} disabled={loading}>İptal</button>
          <button className={`sim-btn confirm ${analysis.riskLevel}`} onClick={onConfirm} disabled={loading}>
            {loading ? (
              <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Siliniyor...</>
            ) : (
              <>🗑️ {analysis.total} Mail Sil</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
