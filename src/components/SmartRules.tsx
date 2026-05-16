"use client";

import { useState, useMemo, useEffect } from "react";

interface SmartRulesProps {
  emails: any[];
  actionHistory: any[];
  mutedSenders: Set<string>;
  onApplyRule: (rule: AutoRule) => void;
}

export interface AutoRule {
  id: string;
  type: "auto_clean" | "auto_archive" | "auto_label" | "auto_mute" | "whitelist";
  name: string;
  description: string;
  condition: string;
  icon: string;
  confidence: number;
  impact: number;
  enabled: boolean;
  category?: string;
  senderEmail?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  promotion: "Promosyon", social: "Sosyal", subscription: "Abonelik",
  notification: "Bildirim", old_unread: "Eski", duplicate_sender: "Tekrar",
  important: "Önemli",
};

export function SmartRules({ emails, actionHistory, mutedSenders, onApplyRule }: SmartRulesProps) {
  const [enabledRules, setEnabledRules] = useState<Set<string>>(new Set());
  const [expandedRule, setExpandedRule] = useState<string | null>(null);

  // Load saved rules from DB
  useEffect(() => {
    const loadRules = async () => {
      try {
        const res = await fetch("/api/user/rules");
        if (res.ok) {
          const data = await res.json();
          const activeIds = data.rules.filter((r: any) => r.isActive).map((r: any) => r.name);
          setEnabledRules(new Set(activeIds));
        }
      } catch {}
    };
    loadRules();
  }, []);

  const suggestions = useMemo(() => {
    const rules: AutoRule[] = [];
    const senderCounts = new Map<string, { name: string; count: number; cats: Record<string, number>; readRate: number; read: number }>();

    for (const e of emails) {
      const s = senderCounts.get(e.fromEmail);
      if (s) {
        s.count++;
        s.cats[e.category] = (s.cats[e.category] || 0) + 1;
        if (e.isRead) s.read++;
      } else {
        senderCounts.set(e.fromEmail, { name: e.from, count: 1, cats: { [e.category]: 1 }, readRate: 0, read: e.isRead ? 1 : 0 });
      }
    }

    // Rule: Auto-clean old promotions
    const promoCount = emails.filter((e: any) => e.category === "promotion").length;
    if (promoCount > 10) {
      const oldPromos = emails.filter((e: any) => e.category === "promotion" && (Date.now() - new Date(e.date).getTime()) > 14 * 86400000).length;
      if (oldPromos > 5) {
        rules.push({
          id: "auto-clean-promos", type: "auto_clean",
          name: "Eski Promosyonları Otomatik Temizle",
          description: `14 günden eski ${oldPromos} promosyon maili tespit edildi. Bunları otomatik olarak çöp kutusuna taşıyın.`,
          condition: "Kategori = Promosyon VE Yaş > 14 gün", icon: "📢",
          confidence: 92, impact: oldPromos, enabled: enabledRules.has("auto-clean-promos"),
          category: "promotion",
        });
      }
    }

    // Rule: Auto-clean social notifications
    const socialCount = emails.filter((e: any) => e.category === "social").length;
    if (socialCount > 5) {
      const unreadSocial = emails.filter((e: any) => e.category === "social" && !e.isRead).length;
      if (unreadSocial > 3) {
        rules.push({
          id: "auto-clean-social", type: "auto_clean",
          name: "Okunmayan Sosyal Bildirimleri Temizle",
          description: `${unreadSocial} okunmamış sosyal bildirim var. Bunlar genellikle önemsiz bildirimlerdir.`,
          condition: "Kategori = Sosyal VE Okunmamış = Evet", icon: "💬",
          confidence: 78, impact: unreadSocial, enabled: enabledRules.has("auto-clean-social"),
          category: "social",
        });
      }
    }

    // Rule: Mute noisy senders
    for (const [email, data] of senderCounts) {
      if (data.count >= 8 && !mutedSenders.has(email)) {
        const readRate = Math.round((data.read / data.count) * 100);
        if (readRate < 30) {
          rules.push({
            id: `auto-mute-${email}`, type: "auto_mute",
            name: `${data.name} Sessize Al`,
            description: `${data.count} mail gönderdi, sadece %${readRate} okunma oranı. Sessize almak mantıklı olabilir.`,
            condition: `Gönderici = ${email} VE Okuma < %30`, icon: "🔇",
            confidence: 85, impact: data.count, enabled: enabledRules.has(`auto-mute-${email}`),
            senderEmail: email,
          });
        }
      }
    }

    // Rule: Whitelist important senders
    for (const [email, data] of senderCounts) {
      const readRate = Math.round((data.read / data.count) * 100);
      if (data.count >= 2 && readRate >= 90 && (data.cats["important"] || 0) >= 1) {
        rules.push({
          id: `whitelist-${email}`, type: "whitelist",
          name: `${data.name} Her Zaman Koru`,
          description: `Bu göndericiden ${data.count} mail var, %${readRate} okunma. Önemli bir gönderici olarak işaretleyin.`,
          condition: `Gönderici = ${email} VE Okuma > %90`, icon: "⭐",
          confidence: 88, impact: data.count, enabled: enabledRules.has(`whitelist-${email}`),
          senderEmail: email,
        });
      }
    }

    // Rule: Auto-archive subscriptions
    const subCount = emails.filter((e: any) => e.category === "subscription").length;
    if (subCount > 8) {
      rules.push({
        id: "auto-archive-subs", type: "auto_archive",
        name: "Abonelikleri Otomatik Arşivle",
        description: `${subCount} abonelik maili var. Okunmayan abonelikleri otomatik arşivleyin.`,
        condition: "Kategori = Abonelik VE Yaş > 7 gün", icon: "📰",
        confidence: 75, impact: subCount, enabled: enabledRules.has("auto-archive-subs"),
        category: "subscription",
      });
    }

    // Rule: Clean duplicate sender flood
    const dupSender = emails.filter((e: any) => e.category === "duplicate_sender").length;
    if (dupSender > 5) {
      rules.push({
        id: "auto-clean-dups", type: "auto_clean",
        name: "Tekrarlanan Gönderileri Temizle",
        description: `${dupSender} tekrarlanan gönderici tespit edildi. Sadece en son 2 maili bırakıp gerisini temizleyin.`,
        condition: "Kategori = Tekrarlanan VE Skor > 60", icon: "🔁",
        confidence: 82, impact: Math.max(0, dupSender - 2), enabled: enabledRules.has("auto-clean-dups"),
        category: "duplicate_sender",
      });
    }

    // Rule: Notification cleanup
    const oldNotifs = emails.filter((e: any) => e.category === "notification" && (Date.now() - new Date(e.date).getTime()) > 7 * 86400000).length;
    if (oldNotifs > 3) {
      rules.push({
        id: "auto-clean-notifs", type: "auto_clean",
        name: "Eski Bildirimleri Temizle",
        description: `7 günden eski ${oldNotifs} bildirim maili var. Bunlar genelde geçerliliğini yitirmiştir.`,
        condition: "Kategori = Bildirim VE Yaş > 7 gün", icon: "🔔",
        confidence: 70, impact: oldNotifs, enabled: enabledRules.has("auto-clean-notifs"),
        category: "notification",
      });
    }

    return rules.sort((a, b) => b.confidence - a.confidence);
  }, [emails, mutedSenders, enabledRules, actionHistory]);

  const toggleRule = (ruleId: string, rule?: AutoRule) => {
    setEnabledRules((prev) => {
      const next = new Set(prev);
      next.has(ruleId) ? next.delete(ruleId) : next.add(ruleId);
      return next;
    });
    // Save to DB in background
    fetch("/api/user/rules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle",
        ruleId,
        type: rule?.type,
        senderEmail: rule?.senderEmail,
        category: rule?.category,
      }),
    }).catch(() => {});
  };

  const totalImpact = suggestions.filter((r) => enabledRules.has(r.id)).reduce((a, r) => a + r.impact, 0);
  const activeCount = suggestions.filter((r) => enabledRules.has(r.id)).length;

  const typeLabels: Record<string, { label: string; color: string }> = {
    auto_clean: { label: "Otomatik Temizle", color: "#ff6b6b" },
    auto_archive: { label: "Otomatik Arşivle", color: "#339af0" },
    auto_label: { label: "Otomatik Etiketle", color: "#cc5de8" },
    auto_mute: { label: "Otomatik Sessize Al", color: "#ffd43b" },
    whitelist: { label: "Beyaz Liste", color: "#51cf66" },
  };

  return (
    <div className="sr-panel">
      <div className="sr-header">
        <div>
          <h3 className="sr-title">🤖 Akıllı Kural Önerileri</h3>
          <p className="sr-desc">AI tarafından tespit edilen {suggestions.length} kural önerisi</p>
        </div>
        {activeCount > 0 && (
          <div className="sr-active-badge">
            <span className="sr-active-count">{activeCount} aktif</span>
            <span className="sr-active-impact">📧 {totalImpact} mail etkilenecek</span>
          </div>
        )}
      </div>

      {/* Active rules summary */}
      {activeCount > 0 && (
        <div className="sr-active-bar">
          <span>⚡ {activeCount} kural etkin — {totalImpact} mail otomatik işlenecek</span>
          <button className="sr-run-btn" onClick={() => {
            suggestions.filter((r) => enabledRules.has(r.id)).forEach((r) => onApplyRule(r));
          }}>▶️ Kuralları Uygula</button>
        </div>
      )}

      <div className="sr-list">
        {suggestions.map((rule) => {
          const tl = typeLabels[rule.type];
          return (
            <div key={rule.id} className={`sr-item ${enabledRules.has(rule.id) ? "enabled" : ""}`}>
              <div className="sr-item-main" onClick={() => setExpandedRule(expandedRule === rule.id ? null : rule.id)}>
                <div className="sr-item-icon">{rule.icon}</div>
                <div className="sr-item-content">
                  <div className="sr-item-top">
                    <span className="sr-item-name">{rule.name}</span>
                    <span className="sr-item-type" style={{ background: tl.color + "22", color: tl.color }}>{tl.label}</span>
                  </div>
                  <p className="sr-item-desc">{rule.description}</p>
                  <div className="sr-item-meta">
                    <span className="sr-confidence">
                      🎯 %{rule.confidence} güven
                      <span className="sr-conf-bar"><span className="sr-conf-fill" style={{ width: `${rule.confidence}%`, background: rule.confidence >= 80 ? "#51cf66" : rule.confidence >= 60 ? "#ffd43b" : "#ff6b6b" }} /></span>
                    </span>
                    <span className="sr-impact">📧 {rule.impact} mail</span>
                  </div>
                </div>
                <label className="sr-toggle" onClick={(e) => e.stopPropagation()}>
                  <input type="checkbox" checked={enabledRules.has(rule.id)} onChange={() => toggleRule(rule.id, rule)} />
                  <span className="sr-toggle-slider" />
                </label>
              </div>
              {expandedRule === rule.id && (
                <div className="sr-item-details">
                  <div className="sr-detail-row"><span>📋 Koşul:</span><span>{rule.condition}</span></div>
                  <div className="sr-detail-row"><span>📧 Etki:</span><span>{rule.impact} mail etkilenecek</span></div>
                  <div className="sr-detail-row"><span>🎯 Güven:</span><span>%{rule.confidence}</span></div>
                  {rule.senderEmail && <div className="sr-detail-row"><span>👤 Gönderici:</span><span>{rule.senderEmail}</span></div>}
                  <button className="sr-apply-single" onClick={() => onApplyRule(rule)}>
                    ▶️ Bu Kuralı Şimdi Uygula
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {suggestions.length === 0 && (
          <div className="empty-state" style={{ padding: 60 }}>
            <div className="empty-icon">🤖</div>
            <div className="empty-title">Henüz kural önerisi yok</div>
            <div className="empty-desc">Daha fazla mail taranınca AI öneriler oluşturacak</div>
          </div>
        )}
      </div>
    </div>
  );
}
