"use client";

import { useMemo } from "react";
import type { ActionRecord } from "@/components/UndoTimeline";

interface WeeklyReportProps {
  emails: any[];
  actionHistory: ActionRecord[];
  totalTimeSaved: number;
  totalCleaned: number;
}

export function WeeklyReport({ emails, actionHistory, totalTimeSaved, totalCleaned }: WeeklyReportProps) {
  const report = useMemo(() => {
    const now = Date.now();
    const oneWeek = 7 * 24 * 60 * 60 * 1000;
    const thisWeekStart = now - oneWeek;
    const lastWeekStart = now - oneWeek * 2;

    // This week's emails
    const thisWeekEmails = emails.filter((e) => new Date(e.date).getTime() >= thisWeekStart);
    const lastWeekEmails = emails.filter((e) => {
      const t = new Date(e.date).getTime();
      return t >= lastWeekStart && t < thisWeekStart;
    });

    // Actions this week
    const thisWeekActions = actionHistory.filter((a) => a.timestamp >= thisWeekStart);
    const lastWeekActions = actionHistory.filter((a) => a.timestamp >= lastWeekStart && a.timestamp < thisWeekStart);

    const thisWeekCleaned = thisWeekActions.filter((a) => a.status === "active" && a.type === "trash").reduce((acc, a) => acc + a.emailCount, 0);
    const lastWeekCleaned = lastWeekActions.filter((a) => a.status === "active" && a.type === "trash").reduce((acc, a) => acc + a.emailCount, 0);

    // Category breakdown this week
    const thisWeekCats: Record<string, number> = {};
    const lastWeekCats: Record<string, number> = {};
    for (const e of thisWeekEmails) thisWeekCats[e.category] = (thisWeekCats[e.category] || 0) + 1;
    for (const e of lastWeekEmails) lastWeekCats[e.category] = (lastWeekCats[e.category] || 0) + 1;

    // Top new senders this week
    const thisWeekSenders = new Map<string, { name: string; email: string; count: number }>();
    const lastWeekSenderSet = new Set(lastWeekEmails.map((e: any) => e.fromEmail));
    for (const e of thisWeekEmails) {
      const existing = thisWeekSenders.get(e.fromEmail);
      if (existing) existing.count++;
      else thisWeekSenders.set(e.fromEmail, { name: e.from, email: e.fromEmail, count: 1 });
    }
    const newSenders = Array.from(thisWeekSenders.values())
      .filter((s) => !lastWeekSenderSet.has(s.email))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Read rate
    const thisWeekRead = thisWeekEmails.filter((e: any) => e.isRead).length;
    const lastWeekRead = lastWeekEmails.filter((e: any) => e.isRead).length;
    const thisWeekReadRate = thisWeekEmails.length > 0 ? Math.round((thisWeekRead / thisWeekEmails.length) * 100) : 0;
    const lastWeekReadRate = lastWeekEmails.length > 0 ? Math.round((lastWeekRead / lastWeekEmails.length) * 100) : 0;

    // Unsubscribable count
    const thisWeekUnsub = thisWeekEmails.filter((e: any) => e.hasUnsubscribe).length;

    // Per-day distribution (last 7 days)
    const dayLabels = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
    const dayDistribution = Array(7).fill(0);
    for (const e of thisWeekEmails) {
      const day = new Date(e.date).getDay();
      dayDistribution[day === 0 ? 6 : day - 1]++;
    }
    const maxDayCount = Math.max(...dayDistribution, 1);

    return {
      thisWeek: { emails: thisWeekEmails.length, cleaned: thisWeekCleaned, readRate: thisWeekReadRate, unsub: thisWeekUnsub, cats: thisWeekCats },
      lastWeek: { emails: lastWeekEmails.length, cleaned: lastWeekCleaned, readRate: lastWeekReadRate, cats: lastWeekCats },
      newSenders,
      dayLabels,
      dayDistribution,
      maxDayCount,
    };
  }, [emails, actionHistory]);

  const trend = (current: number, previous: number) => {
    if (current > previous) return { icon: "📈", color: "#ff6b6b", label: `+${current - previous}` };
    if (current < previous) return { icon: "📉", color: "#51cf66", label: `${current - previous}` };
    return { icon: "➡️", color: "#ffd43b", label: "0" };
  };

  const emailTrend = trend(report.thisWeek.emails, report.lastWeek.emails);
  const cleanTrend = trend(report.thisWeek.cleaned, report.lastWeek.cleaned);
  const readTrend = trend(report.thisWeek.readRate, report.lastWeek.readRate);

  const CATEGORY_LABELS: Record<string, string> = {
    promotion: "Promosyon", social: "Sosyal", subscription: "Abonelik",
    notification: "Bildirim", old_unread: "Eski", duplicate_sender: "Tekrar",
    important: "Önemli", unknown: "Diğer",
  };

  const CAT_COLORS: Record<string, string> = {
    promotion: "#ff922b", social: "#339af0", subscription: "#cc5de8",
    notification: "#ffd43b", old_unread: "#868e96", duplicate_sender: "#20c997",
    important: "#6c5ce7", unknown: "#adb5bd",
  };

  // Weekly grade
  const grade = report.thisWeek.cleaned >= 30 ? "A+" : report.thisWeek.cleaned >= 20 ? "A" : report.thisWeek.cleaned >= 10 ? "B" : report.thisWeek.cleaned >= 5 ? "C" : "D";
  const gradeColors: Record<string, string> = { "A+": "#51cf66", A: "#51cf66", B: "#339af0", C: "#ffd43b", D: "#ff6b6b" };

  return (
    <div className="wr-panel">
      <div className="wr-header">
        <div>
          <h3 className="wr-title">📋 Haftalık Rapor</h3>
          <p className="wr-desc">Bu haftanın gelen kutusu özeti</p>
        </div>
        <div className="wr-grade" style={{ background: gradeColors[grade] + "22", color: gradeColors[grade] }}>
          <span className="wr-grade-letter">{grade}</span>
          <span className="wr-grade-label">Haftalık Not</span>
        </div>
      </div>

      {/* Comparison Cards */}
      <div className="wr-comparison">
        <div className="wr-comp-card">
          <div className="wr-comp-header">
            <span className="wr-comp-icon">📬</span>
            <span className="wr-comp-title">Gelen Mail</span>
          </div>
          <div className="wr-comp-values">
            <div className="wr-comp-main">
              <span className="wr-comp-num">{report.thisWeek.emails}</span>
              <span className="wr-comp-trend" style={{ color: emailTrend.color }}>{emailTrend.icon} {emailTrend.label}</span>
            </div>
            <span className="wr-comp-prev">Geçen hafta: {report.lastWeek.emails}</span>
          </div>
        </div>

        <div className="wr-comp-card">
          <div className="wr-comp-header">
            <span className="wr-comp-icon">🧹</span>
            <span className="wr-comp-title">Temizlenen</span>
          </div>
          <div className="wr-comp-values">
            <div className="wr-comp-main">
              <span className="wr-comp-num">{report.thisWeek.cleaned}</span>
              <span className="wr-comp-trend" style={{ color: cleanTrend.color === "#ff6b6b" ? "#51cf66" : cleanTrend.color }}>{report.thisWeek.cleaned > report.lastWeek.cleaned ? "📈" : "📉"} {cleanTrend.label}</span>
            </div>
            <span className="wr-comp-prev">Geçen hafta: {report.lastWeek.cleaned}</span>
          </div>
        </div>

        <div className="wr-comp-card">
          <div className="wr-comp-header">
            <span className="wr-comp-icon">📖</span>
            <span className="wr-comp-title">Okuma Oranı</span>
          </div>
          <div className="wr-comp-values">
            <div className="wr-comp-main">
              <span className="wr-comp-num">{report.thisWeek.readRate}%</span>
              <span className="wr-comp-trend" style={{ color: readTrend.color === "#ff6b6b" ? "#51cf66" : readTrend.color }}>{readTrend.icon} {readTrend.label}%</span>
            </div>
            <span className="wr-comp-prev">Geçen hafta: {report.lastWeek.readRate}%</span>
          </div>
        </div>

        <div className="wr-comp-card">
          <div className="wr-comp-header">
            <span className="wr-comp-icon">⏰</span>
            <span className="wr-comp-title">Toplam Tasarruf</span>
          </div>
          <div className="wr-comp-values">
            <div className="wr-comp-main">
              <span className="wr-comp-num">{totalTimeSaved} dk</span>
            </div>
            <span className="wr-comp-prev">Temizlenen: {totalCleaned} mail</span>
          </div>
        </div>
      </div>

      <div className="wr-grid">
        {/* Day Distribution */}
        <div className="wr-section">
          <h4 className="wr-section-title">📊 Günlük Dağılım</h4>
          <div className="wr-days">
            {report.dayLabels.map((label, i) => (
              <div key={label} className="wr-day">
                <div className="wr-day-bar-container">
                  <div className="wr-day-bar" style={{ height: `${(report.dayDistribution[i] / report.maxDayCount) * 100}%` }} />
                </div>
                <span className="wr-day-count">{report.dayDistribution[i]}</span>
                <span className="wr-day-label">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Category Trends */}
        <div className="wr-section">
          <h4 className="wr-section-title">📂 Kategori Trendleri</h4>
          <div className="wr-cat-trends">
            {Object.entries(report.thisWeek.cats).sort((a, b) => b[1] - a[1]).map(([cat, count]) => {
              const prev = report.lastWeek.cats[cat] || 0;
              const diff = count - prev;
              return (
                <div key={cat} className="wr-cat-trend">
                  <div className="wr-cat-trend-left">
                    <div className="wr-cat-dot" style={{ background: CAT_COLORS[cat] || "#adb5bd" }} />
                    <span>{CATEGORY_LABELS[cat] || cat}</span>
                  </div>
                  <div className="wr-cat-trend-right">
                    <span className="wr-cat-count">{count}</span>
                    {diff !== 0 && (
                      <span className="wr-cat-diff" style={{ color: diff > 0 ? "#ff6b6b" : "#51cf66" }}>
                        {diff > 0 ? `+${diff}` : diff}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* New Senders */}
      {report.newSenders.length > 0 && (
        <div className="wr-section wr-new-senders">
          <h4 className="wr-section-title">🆕 Bu Haftanın Yeni Göndericileri</h4>
          <div className="wr-senders-list">
            {report.newSenders.map((s) => (
              <div key={s.email} className="wr-sender-item">
                <div className="wr-sender-avatar">{s.name[0]?.toUpperCase() || "?"}</div>
                <div className="wr-sender-info">
                  <span className="wr-sender-name">{s.name}</span>
                  <span className="wr-sender-email">{s.email}</span>
                </div>
                <span className="wr-sender-count">{s.count} mail</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Smart Recommendations */}
      <div className="wr-section">
        <h4 className="wr-section-title">💡 Akıllı Öneriler</h4>
        <div className="wr-recs">
          {report.thisWeek.unsub > 5 && (
            <div className="wr-rec"><span className="wr-rec-icon">📰</span><span>{report.thisWeek.unsub} abonelik maili geldi. Gereksiz aboneliklerden çıkmayı düşünün.</span></div>
          )}
          {report.thisWeek.readRate < 40 && (
            <div className="wr-rec"><span className="wr-rec-icon">📖</span><span>Okuma oranınız düşük (%{report.thisWeek.readRate}). Gürültülü göndericileri sessize alın.</span></div>
          )}
          {report.thisWeek.emails > report.lastWeek.emails * 1.3 && (
            <div className="wr-rec"><span className="wr-rec-icon">📈</span><span>Bu hafta %{Math.round(((report.thisWeek.emails - report.lastWeek.emails) / Math.max(report.lastWeek.emails, 1)) * 100)} daha fazla mail geldi. Filtreleme önerilir.</span></div>
          )}
          {report.thisWeek.cleaned > 0 && (
            <div className="wr-rec positive"><span className="wr-rec-icon">✨</span><span>Bu hafta {report.thisWeek.cleaned} mail temizlediniz. Harika iş!</span></div>
          )}
          {report.thisWeek.cleaned === 0 && (
            <div className="wr-rec"><span className="wr-rec-icon">🧹</span><span>Bu hafta henüz temizlik yapmadınız. Hızlı temizlik deneyin!</span></div>
          )}
        </div>
      </div>
    </div>
  );
}
