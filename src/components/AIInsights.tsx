"use client";

import { useState, useMemo, useCallback } from "react";

interface AIInsightsProps {
  emails: any[];
  stats: { total: number; promotions: number; social: number; subscriptions: number; notifications: number; oldUnread: number; duplicateSender: number; important: number; cleanable: number };
}

interface InsightCard {
  id: string;
  icon: string;
  title: string;
  body: string;
  type: "pattern" | "warning" | "tip" | "prediction";
  priority: number;
}

interface EmailSummary {
  id: string;
  subject: string;
  from: string;
  summary: string;
  priority: "critical" | "high" | "medium" | "low";
  actionSuggestion: string;
  sentiment: "positive" | "neutral" | "negative" | "urgent";
}

export function AIInsights({ emails, stats }: AIInsightsProps) {
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
  const [summaries, setSummaries] = useState<Map<string, EmailSummary>>(new Map());
  const [summarizing, setSummarizing] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<"insights" | "priorities" | "summarize">("insights");

  // Generate AI insights from patterns
  const insights = useMemo(() => {
    const cards: InsightCard[] = [];
    const now = Date.now();

    // Pattern: Peak sending hours
    const hourCounts = new Array(24).fill(0);
    for (const e of emails) {
      const h = new Date(e.date).getHours();
      hourCounts[h]++;
    }
    const peakHour = hourCounts.indexOf(Math.max(...hourCounts));
    const peakLabel = `${peakHour.toString().padStart(2, "0")}:00`;
    cards.push({
      id: "peak-hour", icon: "🕐", title: "Mail Zirve Saati",
      body: `Maillerinizin çoğu saat ${peakLabel} civarında geliyor. Bu saatlerde bildirim filtreleme önerilir.`,
      type: "pattern", priority: 3,
    });

    // Pattern: Weekend vs weekday
    let weekday = 0, weekend = 0;
    for (const e of emails) {
      const day = new Date(e.date).getDay();
      if (day === 0 || day === 6) weekend++; else weekday++;
    }
    if (weekend > weekday * 0.3) {
      cards.push({
        id: "weekend-flood", icon: "📅", title: "Hafta Sonu Mail Akışı",
        body: `Hafta sonları ${weekend} mail alıyorsunuz (toplam %${Math.round((weekend / emails.length) * 100)}). Bunların çoğu otomatik gönderidir.`,
        type: "warning", priority: 5,
      });
    }

    // Pattern: Unread accumulation
    const unreadCount = emails.filter((e: any) => !e.isRead).length;
    const unreadRate = Math.round((unreadCount / Math.max(emails.length, 1)) * 100);
    if (unreadRate > 50) {
      cards.push({
        id: "unread-pile", icon: "📭", title: "Okunmamış Mail Birikimi",
        body: `Maillerinizin %${unreadRate}'i okunmamış (${unreadCount} mail). Bu, gelen kutunuzun "bilgi kirliliği" yaşadığını gösteriyor.`,
        type: "warning", priority: 7,
      });
    }

    // Pattern: Sender concentration
    const senderCounts = new Map<string, number>();
    for (const e of emails) senderCounts.set(e.fromEmail, (senderCounts.get(e.fromEmail) || 0) + 1);
    const topSender = Array.from(senderCounts.entries()).sort((a, b) => b[1] - a[1])[0];
    if (topSender && topSender[1] > emails.length * 0.1) {
      cards.push({
        id: "sender-concentration", icon: "👤", title: "Gönderici Yoğunlaşması",
        body: `En çok mail gönderen "${topSender[0]}" maillerinizin %${Math.round((topSender[1] / emails.length) * 100)}'ini oluşturuyor (${topSender[1]} mail).`,
        type: "pattern", priority: 4,
      });
    }

    // Prediction: Inbox growth
    const recentEmails = emails.filter((e: any) => now - new Date(e.date).getTime() < 7 * 86400000).length;
    const olderEmails = emails.filter((e: any) => {
      const t = now - new Date(e.date).getTime();
      return t >= 7 * 86400000 && t < 14 * 86400000;
    }).length;
    if (recentEmails > olderEmails * 1.2 && olderEmails > 0) {
      const growthPct = Math.round(((recentEmails - olderEmails) / olderEmails) * 100);
      cards.push({
        id: "growth-prediction", icon: "📈", title: "Büyüme Tahmini",
        body: `Mail akışınız geçen haftaya göre %${growthPct} arttı. Bu hızla 1 ayda ~${Math.round(recentEmails * 4.3)} mail birikebilir.`,
        type: "prediction", priority: 6,
      });
    }

    // Tip: Subscription cleanup
    if (stats.subscriptions > 5) {
      const unusedSubs = emails.filter((e: any) => e.category === "subscription" && !e.isRead).length;
      if (unusedSubs > 3) {
        cards.push({
          id: "sub-cleanup", icon: "📰", title: "Abonelik Optimizasyonu",
          body: `${unusedSubs} okunmamış abonelik maili var. Bu abonelikleri değerlendirip gereksiz olanlardan çıkmanız önerilir.`,
          type: "tip", priority: 5,
        });
      }
    }

    // Pattern: Promotional email timing
    const promoEmails = emails.filter((e: any) => e.category === "promotion");
    if (promoEmails.length > 10) {
      const dayNames = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
      const promoDays = new Array(7).fill(0);
      for (const e of promoEmails) promoDays[new Date(e.date).getDay()]++;
      const peakPromoDay = promoDays.indexOf(Math.max(...promoDays));
      cards.push({
        id: "promo-timing", icon: "🛍️", title: "Promosyon Deseni",
        body: `En çok promosyon ${dayNames[peakPromoDay]} günleri geliyor (${promoDays[peakPromoDay]} mail). Bu gün otomatik temizlik kuralı önerilir.`,
        type: "pattern", priority: 3,
      });
    }

    // Tip: Zero inbox
    if (stats.cleanable > stats.total * 0.5) {
      cards.push({
        id: "zero-inbox", icon: "✨", title: "Sıfır Gelen Kutusu Hedefi",
        body: `Maillerinizin %${Math.round((stats.cleanable / stats.total) * 100)}'i temizlenebilir. Tümünü temizlerseniz ${Math.round(stats.cleanable * 0.3)} dakika tasarruf edersiniz.`,
        type: "tip", priority: 8,
      });
    }

    return cards.sort((a, b) => b.priority - a.priority);
  }, [emails, stats]);

  // AI Priority Scoring
  const priorityEmails = useMemo(() => {
    return emails.map((e: any) => {
      let priority: EmailSummary["priority"] = "low";
      let sentiment: EmailSummary["sentiment"] = "neutral";
      let actionSuggestion = "Okunabilir";

      // Priority logic
      if (e.category === "important") {
        priority = "high";
        actionSuggestion = "Hemen okuyun";
      }
      if (e.subject?.toLowerCase().includes("acil") || e.subject?.toLowerCase().includes("urgent")) {
        priority = "critical";
        sentiment = "urgent";
        actionSuggestion = "ACİL: Hemen yanıtlayın";
      }
      if (e.category === "promotion" && e.score > 70) {
        priority = "low";
        sentiment = "neutral";
        actionSuggestion = "Silinebilir";
      }
      if (!e.isRead && e.category === "important") {
        priority = "critical";
        actionSuggestion = "Okunmamış önemli mail!";
      }
      if (e.category === "social") {
        priority = "low";
        actionSuggestion = "Daha sonra bakılabilir";
      }
      if (e.category === "notification" && e.score < 40) {
        priority = "medium";
        actionSuggestion = "Göz atın";
      }

      // Smart summary generation
      const snippetWords = (e.snippet || "").split(" ").slice(0, 15).join(" ");
      const summary = `${e.from} tarafından gönderildi. ${snippetWords}${(e.snippet || "").split(" ").length > 15 ? "..." : ""}`;

      return { id: e.id, subject: e.subject, from: e.from, summary, priority, actionSuggestion, sentiment } as EmailSummary;
    }).sort((a: EmailSummary, b: EmailSummary) => {
      const order = { critical: 4, high: 3, medium: 2, low: 1 };
      return order[b.priority] - order[a.priority];
    });
  }, [emails]);

  const handleSummarize = useCallback(async (emailId: string) => {
    if (summaries.has(emailId)) {
      setSelectedEmail(emailId);
      return;
    }
    setSummarizing(emailId);
    
    const email = emails.find((e: any) => e.id === emailId);
    if (!email) {
      setSummarizing(null);
      return;
    }

    try {
      const res = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) throw new Error("API yanıt vermedi");
      
      const data = await res.json();
      
      if (data.error) {
        throw new Error(data.error);
      }

      const summary: EmailSummary = {
        id: emailId, 
        subject: email.subject, 
        from: email.from,
        summary: data.summary,
        priority: data.priority || "medium",
        actionSuggestion: data.actionSuggestion || "İncelenebilir",
        sentiment: data.sentiment || "neutral",
      };
      
      setSummaries((prev) => new Map(prev).set(emailId, summary));
      setSelectedEmail(emailId);
    } catch (error) {
      console.error("Özetleme hatası:", error);
      // Hata durumunda varsayılan bir yapı oluştur
      const summary: EmailSummary = {
        id: emailId, 
        subject: email.subject, 
        from: email.from,
        summary: "Özet alınamadı. İnternet bağlantınızı veya API anahtarınızı kontrol edin.",
        priority: "medium",
        actionSuggestion: "Manuel incele",
        sentiment: "neutral",
      };
      setSummaries((prev) => new Map(prev).set(emailId, summary));
      setSelectedEmail(emailId);
    } finally {
      setSummarizing(null);
    }
  }, [emails, summaries]);

  const priorityConfig = {
    critical: { label: "KRİTİK", color: "#ff6b6b", bg: "rgba(255,107,107,0.1)", icon: "🔴" },
    high: { label: "YÜKSEK", color: "#ff922b", bg: "rgba(255,146,43,0.1)", icon: "🟠" },
    medium: { label: "ORTA", color: "#ffd43b", bg: "rgba(255,212,59,0.1)", icon: "🟡" },
    low: { label: "DÜŞÜK", color: "#51cf66", bg: "rgba(81,207,102,0.1)", icon: "🟢" },
  };

  const CATEGORY_LABELS: Record<string, string> = {
    promotion: "Promosyon", social: "Sosyal", subscription: "Abonelik",
    notification: "Bildirim", old_unread: "Eski", duplicate_sender: "Tekrar", important: "Önemli",
  };

  const typeConfig = {
    pattern: { label: "Desen", color: "#339af0", icon: "🔍" },
    warning: { label: "Uyarı", color: "#ff922b", icon: "⚠️" },
    tip: { label: "İpucu", color: "#51cf66", icon: "💡" },
    prediction: { label: "Tahmin", color: "#cc5de8", icon: "🔮" },
  };

  const criticalCount = priorityEmails.filter((e: EmailSummary) => e.priority === "critical").length;
  const highCount = priorityEmails.filter((e: EmailSummary) => e.priority === "high").length;

  return (
    <div className="ai-panel">
      <div className="ai-header">
        <div className="ai-header-left">
          <div className="ai-logo">🧠</div>
          <div>
            <h3 className="ai-title">AI Asistan</h3>
            <p className="ai-desc">Yapay zeka destekli gelen kutusu analizi</p>
          </div>
        </div>
        <div className="ai-status">
          <div className="ai-status-dot" />
          <span>AI Aktif</span>
        </div>
      </div>

      {/* Section tabs */}
      <div className="ai-tabs">
        <button className={`ai-tab ${activeSection === "insights" ? "active" : ""}`} onClick={() => setActiveSection("insights")}>🔍 Öngörüler ({insights.length})</button>
        <button className={`ai-tab ${activeSection === "priorities" ? "active" : ""}`} onClick={() => setActiveSection("priorities")}>
          🎯 Öncelik
          {criticalCount > 0 && <span className="tab-badge">{criticalCount}</span>}
        </button>
        <button className={`ai-tab ${activeSection === "summarize" ? "active" : ""}`} onClick={() => setActiveSection("summarize")}>📝 Özetle</button>
      </div>

      {/* Insights */}
      {activeSection === "insights" && (
        <div className="ai-insights">
          {insights.map((card) => {
            const tc = typeConfig[card.type];
            return (
              <div key={card.id} className={`ai-card ${card.type}`}>
                <div className="ai-card-header">
                  <span className="ai-card-icon">{card.icon}</span>
                  <span className="ai-card-title">{card.title}</span>
                  <span className="ai-card-type" style={{ background: tc.color + "22", color: tc.color }}>{tc.icon} {tc.label}</span>
                </div>
                <p className="ai-card-body">{card.body}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* Priority Matrix */}
      {activeSection === "priorities" && (
        <div className="ai-priorities">
          <div className="ai-priority-summary">
            {(["critical", "high", "medium", "low"] as const).map((level) => {
              const pc = priorityConfig[level];
              const count = priorityEmails.filter((e: EmailSummary) => e.priority === level).length;
              return (
                <div key={level} className="ai-priority-card" style={{ borderColor: pc.color }}>
                  <div className="ai-priority-icon">{pc.icon}</div>
                  <div className="ai-priority-count">{count}</div>
                  <div className="ai-priority-label" style={{ color: pc.color }}>{pc.label}</div>
                </div>
              );
            })}
          </div>
          <div className="ai-priority-list">
            {priorityEmails.slice(0, 20).map((e: EmailSummary) => {
              const pc = priorityConfig[e.priority];
              return (
                <div key={e.id} className="ai-priority-item">
                  <div className="ai-pi-dot" style={{ background: pc.color }} />
                  <div className="ai-pi-content">
                    <div className="ai-pi-top">
                      <span className="ai-pi-from">{e.from}</span>
                      <span className="ai-pi-level" style={{ background: pc.bg, color: pc.color }}>{pc.label}</span>
                    </div>
                    <div className="ai-pi-subject">{e.subject || "(Konu yok)"}</div>
                    <div className="ai-pi-action">{e.actionSuggestion}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Summarize */}
      {activeSection === "summarize" && (
        <div className="ai-summarize">
          <p className="ai-sum-intro">Özetlemek istediğiniz maile tıklayın:</p>
          <div className="ai-sum-grid">
            <div className="ai-sum-list">
              {emails.slice(0, 25).map((e: any) => (
                <div key={e.id} className={`ai-sum-item ${selectedEmail === e.id ? "active" : ""} ${summarizing === e.id ? "loading" : ""}`} onClick={() => handleSummarize(e.id)}>
                  {summarizing === e.id ? (
                    <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                  ) : (
                    <span className="ai-sum-dot">{summaries.has(e.id) ? "✅" : "📧"}</span>
                  )}
                  <div className="ai-sum-item-info">
                    <span className="ai-sum-item-from">{e.from}</span>
                    <span className="ai-sum-item-subject">{e.subject || "(Konu yok)"}</span>
                  </div>
                </div>
              ))}
            </div>
            {selectedEmail && summaries.has(selectedEmail) && (
              <div className="ai-sum-detail">
                <div className="ai-sum-detail-header">
                  <h4>📝 AI Özet</h4>
                  <span className="ai-sum-priority" style={{ background: priorityConfig[summaries.get(selectedEmail)!.priority].bg, color: priorityConfig[summaries.get(selectedEmail)!.priority].color }}>
                    {priorityConfig[summaries.get(selectedEmail)!.priority].icon} {priorityConfig[summaries.get(selectedEmail)!.priority].label}
                  </span>
                </div>
                <div className="ai-sum-meta">
                  <div><strong>Gönderici:</strong> {summaries.get(selectedEmail)!.from}</div>
                  <div><strong>Konu:</strong> {summaries.get(selectedEmail)!.subject}</div>
                </div>
                <div className="ai-sum-text">{summaries.get(selectedEmail)!.summary}</div>
                <div className="ai-sum-action">
                  <span className="ai-sum-action-icon">💡</span>
                  <span><strong>Önerilen Aksiyon:</strong> {summaries.get(selectedEmail)!.actionSuggestion}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
