"use client";

import { useState, useMemo } from "react";

interface SenderProfilesProps {
  emails: any[];
  mutedSenders: Set<string>;
  onMute: (email: string, duration: string) => void;
  onUnmute: (email: string) => void;
  onBulkDelete: (ids: string[]) => void;
}

interface SenderDetail {
  email: string;
  name: string;
  totalEmails: number;
  readCount: number;
  unreadCount: number;
  readRate: number;
  categories: Record<string, number>;
  hasUnsubscribe: boolean;
  firstSeen: string;
  lastSeen: string;
  avgPerWeek: number;
  messageIds: string[];
  avgScore: number;
  isMuted: boolean;
  noisiness: "quiet" | "moderate" | "noisy" | "spammer";
}

const CATEGORY_LABELS: Record<string, string> = {
  promotion: "Promosyon", social: "Sosyal", subscription: "Abonelik",
  notification: "Bildirim", old_unread: "Eski", duplicate_sender: "Tekrar",
  important: "Önemli", unknown: "Diğer",
};

export function SenderProfiles({ emails, mutedSenders, onMute, onUnmute, onBulkDelete }: SenderProfilesProps) {
  const [selectedSender, setSelectedSender] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"emails" | "noise" | "read" | "recent">("noise");
  const [filterType, setFilterType] = useState<"all" | "noisy" | "muted" | "quiet">("all");
  const [muteDialog, setMuteDialog] = useState<string | null>(null);

  const senders = useMemo(() => {
    const map = new Map<string, SenderDetail>();

    for (const e of emails) {
      const existing = map.get(e.fromEmail);
      if (existing) {
        existing.totalEmails++;
        if (e.isRead) existing.readCount++; else existing.unreadCount++;
        existing.categories[e.category] = (existing.categories[e.category] || 0) + 1;
        if (e.hasUnsubscribe) existing.hasUnsubscribe = true;
        existing.messageIds.push(e.id);
        existing.avgScore += e.score;
        const d = new Date(e.date);
        if (d.toISOString() < existing.firstSeen) existing.firstSeen = d.toISOString();
        if (d.toISOString() > existing.lastSeen) existing.lastSeen = d.toISOString();
      } else {
        const d = new Date(e.date);
        map.set(e.fromEmail, {
          email: e.fromEmail, name: e.from, totalEmails: 1,
          readCount: e.isRead ? 1 : 0, unreadCount: e.isRead ? 0 : 1,
          readRate: 0, categories: { [e.category]: 1 },
          hasUnsubscribe: e.hasUnsubscribe,
          firstSeen: d.toISOString(), lastSeen: d.toISOString(),
          avgPerWeek: 0, messageIds: [e.id], avgScore: e.score,
          isMuted: mutedSenders.has(e.fromEmail),
          noisiness: "quiet",
        });
      }
    }

    return Array.from(map.values()).map((s) => {
      s.readRate = s.totalEmails > 0 ? Math.round((s.readCount / s.totalEmails) * 100) : 0;
      s.avgScore = s.totalEmails > 0 ? Math.round(s.avgScore / s.totalEmails) : 0;
      s.isMuted = mutedSenders.has(s.email);

      // Calculate avg per week
      const firstDate = new Date(s.firstSeen).getTime();
      const lastDate = new Date(s.lastSeen).getTime();
      const weeks = Math.max(1, (lastDate - firstDate) / (7 * 24 * 60 * 60 * 1000));
      s.avgPerWeek = Math.round((s.totalEmails / weeks) * 10) / 10;

      // Noisiness level
      if (s.totalEmails >= 15 || s.avgPerWeek >= 5) s.noisiness = "spammer";
      else if (s.totalEmails >= 8 || s.avgPerWeek >= 3) s.noisiness = "noisy";
      else if (s.totalEmails >= 3) s.noisiness = "moderate";
      else s.noisiness = "quiet";

      return s;
    });
  }, [emails, mutedSenders]);

  const filtered = useMemo(() => {
    let list = [...senders];
    if (filterType === "noisy") list = list.filter((s) => s.noisiness === "spammer" || s.noisiness === "noisy");
    if (filterType === "muted") list = list.filter((s) => s.isMuted);
    if (filterType === "quiet") list = list.filter((s) => s.noisiness === "quiet");

    if (sortBy === "emails") list.sort((a, b) => b.totalEmails - a.totalEmails);
    else if (sortBy === "noise") list.sort((a, b) => b.avgPerWeek - a.avgPerWeek);
    else if (sortBy === "read") list.sort((a, b) => a.readRate - b.readRate);
    else if (sortBy === "recent") list.sort((a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime());

    return list;
  }, [senders, filterType, sortBy]);

  const selected = selectedSender ? senders.find((s) => s.email === selectedSender) : null;

  const noiseConfig = {
    quiet: { label: "Sessiz", color: "#51cf66", icon: "🟢" },
    moderate: { label: "Normal", color: "#ffd43b", icon: "🟡" },
    noisy: { label: "Gürültülü", color: "#ff922b", icon: "🟠" },
    spammer: { label: "Spam Riski", color: "#ff6b6b", icon: "🔴" },
  };

  const noisyCount = senders.filter((s) => s.noisiness === "spammer" || s.noisiness === "noisy").length;
  const mutedCount = senders.filter((s) => s.isMuted).length;

  const formatRelative = (dateStr: string) => {
    const d = new Date(dateStr);
    const days = Math.floor((Date.now() - d.getTime()) / 86400000);
    if (days === 0) return "Bugün";
    if (days === 1) return "Dün";
    if (days < 7) return `${days} gün önce`;
    if (days < 30) return `${Math.floor(days / 7)} hafta önce`;
    return `${Math.floor(days / 30)} ay önce`;
  };

  return (
    <div className="sp-container">
      {/* Header */}
      <div className="sp-header">
        <div>
          <h3 className="sp-title">👤 Gönderici Profilleri</h3>
          <p className="sp-desc">{senders.length} gönderici · {noisyCount} gürültülü · {mutedCount} sessize alınmış</p>
        </div>
        <div className="sp-controls">
          <select className="sp-select" value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}>
            <option value="noise">Gürültü Seviyesi</option>
            <option value="emails">Mail Sayısı</option>
            <option value="read">Okuma Oranı</option>
            <option value="recent">Son Aktivite</option>
          </select>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="sp-filters">
        <button className={`sp-filter ${filterType === "all" ? "active" : ""}`} onClick={() => setFilterType("all")}>Tümü ({senders.length})</button>
        <button className={`sp-filter ${filterType === "noisy" ? "active" : ""}`} onClick={() => setFilterType("noisy")}>🔴 Gürültülü ({noisyCount})</button>
        <button className={`sp-filter ${filterType === "muted" ? "active" : ""}`} onClick={() => setFilterType("muted")}>🔇 Sessiz ({mutedCount})</button>
        <button className={`sp-filter ${filterType === "quiet" ? "active" : ""}`} onClick={() => setFilterType("quiet")}>🟢 Sakin ({senders.filter((s) => s.noisiness === "quiet").length})</button>
      </div>

      <div className="sp-layout">
        {/* Sender list */}
        <div className="sp-list">
          {filtered.map((sender) => {
            const nc = noiseConfig[sender.noisiness];
            return (
              <div key={sender.email} className={`sp-card ${selectedSender === sender.email ? "active" : ""} ${sender.isMuted ? "muted" : ""}`} onClick={() => setSelectedSender(sender.email === selectedSender ? null : sender.email)}>
                <div className="sp-card-avatar" style={{ borderColor: nc.color }}>
                  {sender.name[0]?.toUpperCase() || "?"}
                </div>
                <div className="sp-card-info">
                  <div className="sp-card-top">
                    <span className="sp-card-name">{sender.isMuted ? "🔇 " : ""}{sender.name}</span>
                    <span className="sp-card-noise" style={{ color: nc.color }}>{nc.icon} {nc.label}</span>
                  </div>
                  <div className="sp-card-email">{sender.email}</div>
                  <div className="sp-card-stats">
                    <span>📧 {sender.totalEmails}</span>
                    <span>📊 {sender.readRate}% okunma</span>
                    <span>📅 {sender.avgPerWeek}/hafta</span>
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="empty-state" style={{ padding: 40 }}>
              <div className="empty-icon">👤</div>
              <div className="empty-title">Gönderici bulunamadı</div>
            </div>
          )}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="sp-detail">
            <div className="sp-detail-header">
              <div className="sp-detail-avatar" style={{ borderColor: noiseConfig[selected.noisiness].color }}>
                {selected.name[0]?.toUpperCase() || "?"}
              </div>
              <div>
                <h4 className="sp-detail-name">{selected.name}</h4>
                <p className="sp-detail-email">{selected.email}</p>
                <span className="sp-detail-noise" style={{ background: noiseConfig[selected.noisiness].color + "22", color: noiseConfig[selected.noisiness].color }}>
                  {noiseConfig[selected.noisiness].icon} {noiseConfig[selected.noisiness].label}
                </span>
              </div>
            </div>

            <div className="sp-detail-metrics">
              <div className="sp-dm"><div className="sp-dm-val">{selected.totalEmails}</div><div className="sp-dm-label">Toplam Mail</div></div>
              <div className="sp-dm"><div className="sp-dm-val">{selected.readRate}%</div><div className="sp-dm-label">Okuma Oranı</div></div>
              <div className="sp-dm"><div className="sp-dm-val">{selected.avgPerWeek}</div><div className="sp-dm-label">Haftalık Ort.</div></div>
              <div className="sp-dm"><div className="sp-dm-val">{selected.avgScore}</div><div className="sp-dm-label">Ort. Skor</div></div>
            </div>

            {/* Read bar */}
            <div className="sp-readbar">
              <div className="sp-readbar-label">Okunma Oranı</div>
              <div className="sp-readbar-track">
                <div className="sp-readbar-fill" style={{ width: `${selected.readRate}%`, background: selected.readRate > 60 ? "#51cf66" : selected.readRate > 30 ? "#ffd43b" : "#ff6b6b" }} />
              </div>
              <div className="sp-readbar-vals">
                <span>✅ {selected.readCount} okunmuş</span>
                <span>📭 {selected.unreadCount} okunmamış</span>
              </div>
            </div>

            {/* Categories */}
            <div className="sp-detail-cats">
              <div className="sp-detail-cats-title">Kategori Dağılımı</div>
              {Object.entries(selected.categories).sort((a, b) => b[1] - a[1]).map(([cat, count]) => (
                <div key={cat} className="sp-detail-cat">
                  <span className={`email-badge ${cat}`}>{CATEGORY_LABELS[cat] || cat}</span>
                  <span className="sp-detail-cat-count">{count}</span>
                </div>
              ))}
            </div>

            {/* Timeline */}
            <div className="sp-detail-time">
              <div className="sp-detail-time-row"><span>📅 İlk mail:</span><span>{formatRelative(selected.firstSeen)}</span></div>
              <div className="sp-detail-time-row"><span>📅 Son mail:</span><span>{formatRelative(selected.lastSeen)}</span></div>
              {selected.hasUnsubscribe && <div className="sp-detail-time-row"><span>📰 Abonelik:</span><span style={{ color: "#51cf66" }}>Çıkılabilir</span></div>}
            </div>

            {/* Actions */}
            <div className="sp-detail-actions">
              {selected.isMuted ? (
                <button className="sp-action-btn unmute" onClick={() => onUnmute(selected.email)}>🔊 Sesi Aç</button>
              ) : (
                <button className="sp-action-btn mute" onClick={() => setMuteDialog(selected.email)}>🔇 Sessize Al</button>
              )}
              <button className="sp-action-btn delete" onClick={() => onBulkDelete(selected.messageIds)}>🗑️ Tüm Maillerini Sil ({selected.totalEmails})</button>
            </div>
          </div>
        )}
      </div>

      {/* Mute Duration Dialog */}
      {muteDialog && (
        <div className="sim-overlay" onClick={() => setMuteDialog(null)}>
          <div className="mute-dialog" onClick={(e) => e.stopPropagation()}>
            <h3 className="mute-dialog-title">🔇 Sessize Alma Süresi</h3>
            <p className="mute-dialog-desc">Bu göndericiden gelen mailler gizlenecek</p>
            <div className="mute-options">
              {[
                { value: "1w", label: "1 Hafta", icon: "📅" },
                { value: "1m", label: "1 Ay", icon: "📆" },
                { value: "3m", label: "3 Ay", icon: "🗓️" },
                { value: "forever", label: "Süresiz", icon: "♾️" },
              ].map((opt) => (
                <button key={opt.value} className="mute-option" onClick={() => { onMute(muteDialog, opt.value); setMuteDialog(null); }}>
                  <span className="mute-option-icon">{opt.icon}</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
            <button className="mute-cancel" onClick={() => setMuteDialog(null)}>İptal</button>
          </div>
        </div>
      )}
    </div>
  );
}
