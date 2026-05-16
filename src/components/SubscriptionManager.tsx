"use client";

import { useState } from "react";

interface Subscription {
  email: string;
  name: string;
  count: number;
  hasUnsubscribe: boolean;
  unsubscribeUrl?: string;
  unsubscribeEmail?: string;
  category: string;
  messageIds: string[];
}

interface SubscriptionManagerProps {
  emails: any[];
  onUnsubscribe: (email: string, unsubscribeUrl?: string, unsubscribeEmail?: string) => void;
  onBulkDelete: (ids: string[]) => void;
}

export function SubscriptionManager({
  emails,
  onUnsubscribe,
  onBulkDelete,
}: SubscriptionManagerProps) {
  const [filter, setFilter] = useState<"all" | "unsubscribable">("all");
  const [selectedSubs, setSelectedSubs] = useState<Set<string>>(new Set());

  // Group emails by sender with subscription info
  const subscriptions: Subscription[] = [];
  const senderMap = new Map<string, Subscription>();

  for (const e of emails) {
    if (e.category === "promotion" || e.category === "subscription" || e.hasUnsubscribe) {
      const existing = senderMap.get(e.fromEmail);
      if (existing) {
        existing.count++;
        existing.messageIds.push(e.id);
        if (e.hasUnsubscribe) existing.hasUnsubscribe = true;
      } else {
        const sub: Subscription = {
          email: e.fromEmail,
          name: e.from,
          count: 1,
          hasUnsubscribe: e.hasUnsubscribe,
          unsubscribeUrl: e.unsubscribeUrl,
          unsubscribeEmail: e.unsubscribeEmail,
          category: e.category,
          messageIds: [e.id],
        };
        senderMap.set(e.fromEmail, sub);
        subscriptions.push(sub);
      }
    }
  }

  subscriptions.sort((a, b) => b.count - a.count);

  const filtered =
    filter === "unsubscribable"
      ? subscriptions.filter((s) => s.hasUnsubscribe)
      : subscriptions;

  const toggleSub = (email: string) => {
    setSelectedSubs((prev) => {
      const next = new Set(prev);
      next.has(email) ? next.delete(email) : next.add(email);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedSubs.size === filtered.length) {
      setSelectedSubs(new Set());
    } else {
      setSelectedSubs(new Set(filtered.map((s) => s.email)));
    }
  };

  const handleBulkClean = () => {
    const ids: string[] = [];
    for (const sub of subscriptions) {
      if (selectedSubs.has(sub.email)) {
        ids.push(...sub.messageIds);
      }
    }
    if (ids.length > 0) onBulkDelete(ids);
  };

  const totalMails = filtered.reduce((acc, s) => acc + s.count, 0);

  return (
    <div className="sub-manager">
      <div className="sub-header">
        <div>
          <h3 className="sub-title">📰 Abonelik Yönetimi</h3>
          <p className="sub-desc">
            {subscriptions.length} abonelik · {totalMails} mail
          </p>
        </div>
        <div className="sub-filters">
          <button
            className={`sub-filter ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
          >
            Tümü ({subscriptions.length})
          </button>
          <button
            className={`sub-filter ${filter === "unsubscribable" ? "active" : ""}`}
            onClick={() => setFilter("unsubscribable")}
          >
            Çıkılabilir ({subscriptions.filter((s) => s.hasUnsubscribe).length})
          </button>
        </div>
      </div>

      {selectedSubs.size > 0 && (
        <div className="sub-actions">
          <span className="sub-selected">{selectedSubs.size} seçili</span>
          <button className="sub-action-btn delete" onClick={handleBulkClean}>
            🗑️ Tüm Maillerini Sil
          </button>
        </div>
      )}

      <div className="sub-list">
        <div className="sub-list-header">
          <label className="sub-check-all">
            <input
              type="checkbox"
              checked={selectedSubs.size === filtered.length && filtered.length > 0}
              onChange={selectAll}
            />
          </label>
          <span className="sub-col-name">Gönderici</span>
          <span className="sub-col-count">Mail</span>
          <span className="sub-col-status">Durum</span>
          <span className="sub-col-action">İşlem</span>
        </div>

        {filtered.map((sub) => (
          <div
            key={sub.email}
            className={`sub-item ${selectedSubs.has(sub.email) ? "selected" : ""}`}
          >
            <input
              type="checkbox"
              checked={selectedSubs.has(sub.email)}
              onChange={() => toggleSub(sub.email)}
              className="sub-checkbox"
            />
            <div className="sub-info">
              <div className="sub-sender-avatar">
                {sub.name[0]?.toUpperCase() || "?"}
              </div>
              <div>
                <div className="sub-sender-name">{sub.name}</div>
                <div className="sub-sender-email">{sub.email}</div>
              </div>
            </div>
            <span className="sub-mail-count">{sub.count}</span>
            <span className={`sub-status ${sub.hasUnsubscribe ? "can-unsub" : "no-unsub"}`}>
              {sub.hasUnsubscribe ? "✅ Çıkılabilir" : "🔒 Manuel"}
            </span>
            <div className="sub-item-actions">
              <button
                className="sub-mini-btn danger"
                onClick={(e) => {
                  e.stopPropagation();
                  onBulkDelete(sub.messageIds);
                }}
                title="Tüm maillerini sil"
              >
                🗑️
              </button>
              {sub.hasUnsubscribe && (
                <button
                  className="sub-mini-btn warning"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUnsubscribe(sub.email, sub.unsubscribeUrl, sub.unsubscribeEmail);
                  }}
                  title="Abonelikten çık"
                >
                  🚫
                </button>
              )}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="empty-state" style={{ padding: 40 }}>
            <div className="empty-icon">📭</div>
            <div className="empty-title">Abonelik bulunamadı</div>
          </div>
        )}
      </div>
    </div>
  );
}
