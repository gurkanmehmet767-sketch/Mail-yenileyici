"use client";

import { useState, useCallback, useEffect } from "react";
import type { Session } from "next-auth";
import { ReportsPanel } from "@/components/ReportsPanel";
import { SubscriptionManager } from "@/components/SubscriptionManager";
import { SenderTrust } from "@/components/SenderTrust";
import { SimulationModal } from "@/components/SimulationModal";
import { UndoTimeline, type ActionRecord } from "@/components/UndoTimeline";
import { InboxHealth } from "@/components/InboxHealth";
import { SenderProfiles } from "@/components/SenderProfiles";
import { WeeklyReport } from "@/components/WeeklyReport";
import { SmartRules, type AutoRule } from "@/components/SmartRules";
import { AIInsights } from "@/components/AIInsights";

interface EmailMessage {
  id: string;
  threadId: string;
  from: string;
  fromEmail: string;
  subject: string;
  snippet: string;
  date: string;
  labels: string[];
  isRead: boolean;
  hasUnsubscribe: boolean;
  category: string;
  score: number;
}

interface ScanResult {
  emails: EmailMessage[];
  nextPageToken?: string;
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
  topSenders: { name: string; count: number; email: string }[];
}

interface Toast {
  message: string;
  type: "success" | "error" | "info";
}

const CATEGORIES = [
  { key: "all", label: "Tümü" },
  { key: "promotion", label: "Promosyon" },
  { key: "social", label: "Sosyal" },
  { key: "subscription", label: "Abonelik" },
  { key: "notification", label: "Bildirim" },
  { key: "old_unread", label: "Eski" },
  { key: "duplicate_sender", label: "Tekrar" },
  { key: "important", label: "Önemli" },
];

const CATEGORY_LABELS: Record<string, string> = {
  promotion: "Promosyon",
  social: "Sosyal",
  subscription: "Abonelik",
  notification: "Bildirim",
  old_unread: "Eski",
  duplicate_sender: "Tekrar",
  important: "Önemli",
  unknown: "Diğer",
};

export function Dashboard({
  session,
  onSignOut,
}: {
  session: Session;
  onSignOut: () => void;
}) {
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [scanning, setScanning] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<Toast | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [mainTab, setMainTab] = useState<"inbox" | "reports" | "subscriptions" | "trust" | "health" | "history" | "profiles" | "weekly" | "ai" | "rules">("inbox");

  // Token refresh on 401
  const refreshToken = useCallback(async () => {
    try {
      await fetch("/api/auth/refresh", { method: "POST" });
    } catch {}
  }, []);

  // Smart Mute state
  const [mutedSenders, setMutedSenders] = useState<Set<string>>(new Set());

  // Simulation state
  const [showSimulation, setShowSimulation] = useState(false);
  const [simulationEmails, setSimulationEmails] = useState<EmailMessage[]>([]);

  // Undo timeline state
  const [actionHistory, setActionHistory] = useState<ActionRecord[]>([]);

  // Cumulative stats
  const [totalCleaned, setTotalCleaned] = useState(0);
  const [totalTimeSaved, setTotalTimeSaved] = useState(0);

  // Load history and muted senders from DB
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const res = await fetch("/api/user/preferences");
        if (res.ok) {
          const data = await res.json();
          if (data.actionHistory) {
            // Parse JSON strings back to objects
            const parsedHistory = data.actionHistory.map((r: any) => ({
              ...r,
              emailIds: typeof r.emailIds === "string" ? JSON.parse(r.emailIds) : r.emailIds,
              categories: typeof r.categories === "string" ? JSON.parse(r.categories) : r.categories,
              storageMB: r.storageMB.toString()
            }));
            setActionHistory(parsedHistory);
            
            const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
            const activeFiltered = parsedHistory.filter((r: ActionRecord) => new Date(r.timestamp).getTime() > thirtyDaysAgo && r.status === "active");
            
            setTotalCleaned(activeFiltered.filter((r: ActionRecord) => r.type === "trash").reduce((a: number, r: ActionRecord) => a + r.emailCount, 0));
            setTotalTimeSaved(activeFiltered.reduce((a: number, r: ActionRecord) => a + r.timeSavedMin, 0));
          }
          if (data.mutedSenders) {
            setMutedSenders(new Set(data.mutedSenders));
          }
        }
      } catch (err) {
        console.error("Failed to load preferences", err);
      }
    };
    loadPreferences();
  }, []);

  const showToast = useCallback((message: string, type: Toast["type"] = "info") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  // Mute handlers
  const handleMute = useCallback(async (email: string, duration: string) => {
    setMutedSenders((prev) => new Set([...prev, email]));
    showToast(`${email} sessize alındı (${duration === 'forever' ? 'süresiz' : duration})`, "success");
    try {
      await fetch("/api/user/preferences", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "mute_sender", email }) });
    } catch (e) {}
  }, [showToast]);

  const handleUnmute = useCallback(async (email: string) => {
    setMutedSenders((prev) => { const next = new Set(prev); next.delete(email); return next; });
    showToast(`${email} sesi açıldı`, "info");
    try {
      await fetch("/api/user/preferences", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "unmute_sender", email }) });
    } catch (e) {}
  }, [showToast]);

  const handleScan = useCallback(async (isLoadMore = false) => {
    if (scanning) return;
    setScanning(true);
    try {
      const pageToken = isLoadMore ? scanResult?.nextPageToken : undefined;
      const url = pageToken ? `/api/emails/scan?pageToken=${pageToken}` : "/api/emails/scan";
      
      const res = await fetch(url);
      if (!res.ok) throw new Error("Tarama başarısız");
      const data = await res.json();
      
      if (isLoadMore && scanResult) {
        setScanResult({
          ...scanResult,
          emails: [...scanResult.emails, ...data.emails],
          nextPageToken: data.nextPageToken,
          stats: {
            ...scanResult.stats,
            total: scanResult.stats.total + data.stats.total,
            cleanable: scanResult.stats.cleanable + data.stats.cleanable,
          }
        });
        showToast(`${data.emails.length} yeni mail yüklendi`, "success");
      } else {
        setScanResult(data);
        setSelectedIds(new Set());
        showToast(`${data.stats.total} mail tarandı, ${data.stats.cleanable} temizlenebilir`, "success");
      }
    } catch (err: any) {
      if (err.message?.includes("401") || err.message?.includes("token")) {
        await refreshToken();
        showToast("Oturum yenilendi, tekrar deneyin", "info");
      } else {
        showToast(err.message || "Tarama hatası", "error");
      }
    } finally {
      setScanning(false);
    }
  }, [showToast, scanResult, scanning]);

  const handleMarkRead = useCallback(async () => {
    if (selectedIds.size === 0) return;
    setActionLoading(true);
    try {
      const ids = Array.from(selectedIds);
      const res = await fetch("/api/emails/mark-read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageIds: ids }),
      });
      if (!res.ok) throw new Error("Okundu işaretleme başarısız");
      const data = await res.json();
      if (scanResult) {
        setScanResult({
          ...scanResult,
          emails: scanResult.emails.map((e) =>
            selectedIds.has(e.id) ? { ...e, isRead: true } : e
          ),
        });
      }
      setSelectedIds(new Set());
      showToast(`${data.success} mail okundu işaretlendi`, "success");
    } catch (err: any) {
      showToast(err.message || "Hata oluştu", "error");
    } finally {
      setActionLoading(false);
    }
  }, [selectedIds, scanResult, showToast]);

  const handleArchive = useCallback(async () => {
    if (selectedIds.size === 0) return;
    setActionLoading(true);
    try {
      const ids = Array.from(selectedIds);
      const res = await fetch("/api/emails/archive", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageIds: ids }),
      });
      if (!res.ok) throw new Error("Arşivleme başarısız");
      const data = await res.json();
      if (scanResult) {
        setScanResult({
          ...scanResult,
          emails: scanResult.emails.filter((e) => !selectedIds.has(e.id)),
        });
      }
      setSelectedIds(new Set());
      showToast(`${data.success} mail arşivlendi`, "success");
    } catch (err: any) {
      showToast(err.message || "Hata oluştu", "error");
    } finally {
      setActionLoading(false);
    }
  }, [selectedIds, scanResult, showToast]);

  const handleUnsubscribe = useCallback(async (email: string, unsubscribeUrl?: string, unsubscribeEmail?: string) => {
    setActionLoading(true);
    showToast(`${email} için abonelik iptali deneniyor...`, "info");
    try {
      const res = await fetch("/api/emails/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unsubscribeUrl, unsubscribeEmail, fromEmail: email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Abonelik iptali başarısız");
      showToast(`✅ ${email}: ${data.message}`, "success");
    } catch (err: any) {
      showToast(`❌ ${err.message}`, "error");
    } finally {
      setActionLoading(false);
    }
  }, [showToast]);

  const filteredEmails = scanResult?.emails.filter((e) => {
    if (activeCategory === "all") return true;
    return e.category === activeCategory;
  }) || [];

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredEmails.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredEmails.map((e) => e.id)));
    }
  };

  // Opens simulation modal instead of deleting directly
  const handleBulkDeleteRequest = useCallback(() => {
    if (selectedIds.size === 0) return;
    const emails = scanResult?.emails.filter((e) => selectedIds.has(e.id)) || [];
    setSimulationEmails(emails);
    setShowSimulation(true);
  }, [selectedIds, scanResult]);

  // Actual delete after simulation confirmation
  const handleConfirmedDelete = useCallback(async () => {
    if (simulationEmails.length === 0) return;
    setActionLoading(true);
    try {
      const ids = simulationEmails.map((e) => e.id);
      const res = await fetch("/api/emails/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageIds: ids, action: "trash" }),
      });
      if (!res.ok) throw new Error("Silme başarısız");
      const data = await res.json();

      // Build category breakdown
      const categories: Record<string, number> = {};
      for (const e of simulationEmails) {
        categories[e.category] = (categories[e.category] || 0) + 1;
      }

      // Add to undo timeline
      const record: ActionRecord = {
        id: `action-${Date.now()}`,
        timestamp: Date.now(),
        type: "trash",
        emailCount: ids.length,
        emailIds: ids,
        categories,
        status: "active",
        storageMB: ((ids.length * 75) / 1024).toFixed(1),
        timeSavedMin: Math.round((ids.length * 18) / 60),
      };
      
      setActionHistory((prev) => [record, ...prev]);
      setTotalCleaned((prev) => prev + ids.length);
      setTotalTimeSaved((prev) => prev + record.timeSavedMin);

      // Save to DB in background
      fetch("/api/user/preferences", { 
        method: "POST", 
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({ type: "add_action", record }) 
      }).catch(e => console.error("History save failed", e));

      // Remove from list
      if (scanResult) {
        setScanResult({
          ...scanResult,
          emails: scanResult.emails.filter((e) => !selectedIds.has(e.id)),
        });
      }
      setSelectedIds(new Set());
      setShowSimulation(false);
      setSimulationEmails([]);
      showToast(`${data.success} mail silindi · ${record.timeSavedMin} dk tasarruf`, "success");
    } catch (err: any) {
      showToast(err.message || "Silme hatası", "error");
    } finally {
      setActionLoading(false);
    }
  }, [simulationEmails, scanResult, selectedIds, showToast]);

  // Undo from timeline
  const handleTimelineUndo = useCallback(async (record: ActionRecord) => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/emails/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageIds: record.emailIds, action: "untrash" }),
      });
      if (!res.ok) throw new Error("Geri alma başarısız");
      const data = await res.json();

      setActionHistory((prev) =>
        prev.map((r) => r.id === record.id ? { ...r, status: "undone" as const } : r)
      );
      setTotalCleaned((prev) => Math.max(0, prev - record.emailCount));
      setTotalTimeSaved((prev) => Math.max(0, prev - record.timeSavedMin));

      // Update DB in background
      fetch("/api/user/preferences", { 
        method: "POST", 
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({ type: "update_action_status", recordId: record.id, status: "undone" }) 
      }).catch(e => console.error("Undo save failed", e));

      showToast(`${data.success} mail geri alındı`, "success");
      if (scanResult) handleScan(); // Refresh
    } catch (err: any) {
      showToast(err.message || "Geri alma hatası", "error");
    } finally {
      setActionLoading(false);
    }
  }, [showToast, scanResult, handleScan]);

  const handleQuickClean = useCallback(
    (category: string) => {
      if (!scanResult) return;
      const emails = scanResult.emails.filter((e) => e.category === category && e.score >= 60);
      if (emails.length === 0) {
        showToast("Temizlenecek mail bulunamadı", "info");
        return;
      }
      // Open simulation with these emails
      setSelectedIds(new Set(emails.map((e) => e.id)));
      setSimulationEmails(emails);
      setShowSimulation(true);
    },
    [scanResult, showToast]
  );

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      const now = new Date();
      const diff = now.getTime() - d.getTime();
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      if (days === 0) return "Bugün";
      if (days === 1) return "Dün";
      if (days < 7) return `${days} gün önce`;
      if (days < 30) return `${Math.floor(days / 7)} hafta önce`;
      return `${Math.floor(days / 30)} ay önce`;
    } catch {
      return "";
    }
  };

  const userInitial = session.user?.name?.[0]?.toUpperCase() || "U";

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-left">
          <div className="header-logo">📧</div>
          <span className="header-title">Mail Yenileyici</span>
        </div>
        <div className="header-right">
          {/* Time Saved Badge */}
          {totalCleaned > 0 && (
            <div className="header-badge" id="time-saved-badge">
              <span className="header-badge-icon">⏰</span>
              <span className="header-badge-text">{totalTimeSaved} dk tasarruf</span>
            </div>
          )}
          <div className="header-user">
            <div className="header-avatar">
              {session.user?.image ? (
                <img src={session.user.image} alt="" />
              ) : (
                userInitial
              )}
            </div>
            <span className="header-name">{session.user?.name || "Kullanıcı"}</span>
          </div>
          <button className="header-signout" onClick={onSignOut} id="signout-btn">
            Çıkış
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        {/* Scan Button */}
        <div className="scan-section">
          <button
            className={`scan-btn ${scanning ? "scanning" : ""}`}
            onClick={() => handleScan()}
            disabled={scanning}
            id="scan-btn"
          >
            {scanning ? (
              <>
                <div className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
                Taranıyor...
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/>
                  <path d="m21 21-4.3-4.3"/>
                </svg>
                {scanResult ? "Tekrar Tara" : "Gelen Kutusunu Tara"}
              </>
            )}
          </button>
          
          {scanResult?.nextPageToken && (
            <button
              className={`scan-btn secondary ${scanning ? "scanning" : ""}`}
              onClick={() => handleScan(true)}
              disabled={scanning}
              style={{ marginLeft: '12px', background: 'var(--surface)', color: 'var(--text)' }}
            >
              {scanning ? "Yükleniyor..." : "Daha Fazla Yükle"}
            </button>
          )}
        </div>

        {/* Stats + Tabs */}
        {scanResult && (
          <>
            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon">📬</div>
                <div className="stat-value">{scanResult.stats.total}</div>
                <div className="stat-label">Toplam Mail</div>
              </div>
              <div className="stat-card cleanable">
                <div className="stat-icon">🧹</div>
                <div className="stat-value">{scanResult.stats.cleanable}</div>
                <div className="stat-label">Temizlenebilir</div>
              </div>
              <div className="stat-card promotion">
                <div className="stat-icon">📢</div>
                <div className="stat-value">{scanResult.stats.promotions}</div>
                <div className="stat-label">Promosyon</div>
              </div>
              <div className="stat-card social">
                <div className="stat-icon">💬</div>
                <div className="stat-value">{scanResult.stats.social}</div>
                <div className="stat-label">Sosyal</div>
              </div>
              <div className="stat-card subscription">
                <div className="stat-icon">📰</div>
                <div className="stat-value">{scanResult.stats.subscriptions}</div>
                <div className="stat-label">Abonelik</div>
              </div>
              <div className="stat-card notification">
                <div className="stat-icon">🔔</div>
                <div className="stat-value">{scanResult.stats.notifications}</div>
                <div className="stat-label">Bildirim</div>
              </div>
              <div className="stat-card old-unread">
                <div className="stat-icon">📭</div>
                <div className="stat-value">{scanResult.stats.oldUnread}</div>
                <div className="stat-label">Eski Okunmamış</div>
              </div>
              <div className="stat-card duplicate">
                <div className="stat-icon">🔁</div>
                <div className="stat-value">{scanResult.stats.duplicateSender}</div>
                <div className="stat-label">Tekrarlanan</div>
              </div>
            </div>

            {/* Main Navigation Tabs */}
            <div className="main-tabs">
              <button className={`main-tab ${mainTab === "inbox" ? "active" : ""}`} onClick={() => setMainTab("inbox")} id="main-tab-inbox">📥 Gelen Kutusu</button>
              <button className={`main-tab ${mainTab === "reports" ? "active" : ""}`} onClick={() => setMainTab("reports")} id="main-tab-reports">📊 Raporlar</button>
              <button className={`main-tab ${mainTab === "subscriptions" ? "active" : ""}`} onClick={() => setMainTab("subscriptions")} id="main-tab-subs">📰 Abonelikler</button>
              <button className={`main-tab ${mainTab === "trust" ? "active" : ""}`} onClick={() => setMainTab("trust")} id="main-tab-trust">🛡️ Güven</button>
              <button className={`main-tab ${mainTab === "profiles" ? "active" : ""}`} onClick={() => setMainTab("profiles")} id="main-tab-profiles">
                👤 Profiller
                {mutedSenders.size > 0 && <span className="tab-badge mute">{mutedSenders.size}</span>}
              </button>
              <button className={`main-tab ${mainTab === "weekly" ? "active" : ""}`} onClick={() => setMainTab("weekly")} id="main-tab-weekly">📋 Haftalık</button>
              <button className={`main-tab ${mainTab === "ai" ? "active" : ""}`} onClick={() => setMainTab("ai")} id="main-tab-ai">🧠 AI</button>
              <button className={`main-tab ${mainTab === "rules" ? "active" : ""}`} onClick={() => setMainTab("rules")} id="main-tab-rules">🤖 Kurallar</button>
              <button className={`main-tab ${mainTab === "health" ? "active" : ""}`} onClick={() => setMainTab("health")} id="main-tab-health">🏥 Sağlık</button>
              <button className={`main-tab ${mainTab === "history" ? "active" : ""}`} onClick={() => setMainTab("history")} id="main-tab-history">
                ↩️ Geçmiş
                {actionHistory.length > 0 && <span className="tab-badge">{actionHistory.length}</span>}
              </button>
            </div>

            {/* Tab Content: Inbox */}
            {mainTab === "inbox" && (
            <div className="content-grid">
              <div className="email-panel">
                <div className="panel-header">
                  <span className="panel-title">Mailler</span>
                  <span className="panel-count">{filteredEmails.length}</span>
                </div>

                <div className="category-tabs">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.key}
                      className={`cat-tab ${activeCategory === cat.key ? "active" : ""}`}
                      onClick={() => {
                        setActiveCategory(cat.key);
                        setSelectedIds(new Set());
                      }}
                      id={`tab-${cat.key}`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                {filteredEmails.length > 0 && (
                  <div className="bulk-actions">
                    <label className="bulk-select-all">
                      <input
                        type="checkbox"
                        checked={selectedIds.size === filteredEmails.length && filteredEmails.length > 0}
                        onChange={toggleSelectAll}
                      />
                      Tümünü Seç
                    </label>
                    {selectedIds.size > 0 && (
                      <>
                        <button
                          className="bulk-btn delete"
                          onClick={handleBulkDeleteRequest}
                          disabled={actionLoading}
                          id="bulk-delete-btn"
                        >
                          {actionLoading ? "İşleniyor..." : `🗑️ Sil (${selectedIds.size})`}
                        </button>
                        <button
                          className="bulk-btn undo"
                          onClick={handleMarkRead}
                          disabled={actionLoading}
                          id="bulk-mark-read-btn"
                          style={{ background: 'rgba(51,154,240,0.1)', color: 'var(--info)', border: '1px solid rgba(51,154,240,0.3)' }}
                        >
                          ✅ Okundu
                        </button>
                        <button
                          className="bulk-btn undo"
                          onClick={handleArchive}
                          disabled={actionLoading}
                          id="bulk-archive-btn"
                          style={{ background: 'rgba(81,207,102,0.1)', color: 'var(--success)', border: '1px solid rgba(81,207,102,0.3)' }}
                        >
                          📁 Arşivle
                        </button>
                      </>
                    )}
                    <span className="bulk-count">
                      {selectedIds.size > 0
                        ? `${selectedIds.size} seçili`
                        : `${filteredEmails.length} mail`}
                    </span>
                  </div>
                )}

                <div className="email-list">
                  {filteredEmails.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">📭</div>
                      <div className="empty-title">Bu kategoride mail yok</div>
                      <div className="empty-desc">Başka bir kategori deneyin</div>
                    </div>
                  ) : (
                    filteredEmails.map((email) => (
                      <div
                        key={email.id}
                        className={`email-item ${selectedIds.has(email.id) ? "selected" : ""}`}
                        onClick={() => toggleSelect(email.id)}
                      >
                        <input
                          type="checkbox"
                          className="email-checkbox"
                          checked={selectedIds.has(email.id)}
                          onChange={() => toggleSelect(email.id)}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <div className="email-body">
                          <div className="email-top">
                            <span className="email-sender">{email.from}</span>
                            <span className="email-date">{formatDate(email.date)}</span>
                          </div>
                          <div className="email-subject">{email.subject || "(Konu yok)"}</div>
                          <div className="email-meta">
                            <span className={`email-badge ${email.category}`}>
                              {CATEGORY_LABELS[email.category] || email.category}
                            </span>
                            <span className="email-score">
                              %{email.score}
                              <span className="score-bar">
                                <span
                                  className={`score-fill ${
                                    email.score >= 70 ? "high" : email.score >= 40 ? "medium" : "low"
                                  }`}
                                  style={{ width: `${email.score}%` }}
                                />
                              </span>
                            </span>
                            {email.hasUnsubscribe && (
                              <span className="email-badge subscription" style={{ fontSize: 9 }}>
                                Unsubscribe
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="side-panel">
                <div className="side-card">
                  <div className="side-card-title">⚡ Hızlı Temizlik</div>
                  <div className="quick-action" onClick={() => handleQuickClean("promotion")} id="quick-promo">
                    <div className="quick-action-icon red">📢</div>
                    <div className="quick-action-text">
                      <h4>Promosyonları Temizle</h4>
                      <p>{scanResult.stats.promotions} promosyon maili</p>
                    </div>
                  </div>
                  <div className="quick-action" onClick={() => handleQuickClean("social")} id="quick-social">
                    <div className="quick-action-icon blue">💬</div>
                    <div className="quick-action-text">
                      <h4>Sosyal Bildirimleri Temizle</h4>
                      <p>{scanResult.stats.social} sosyal bildirim</p>
                    </div>
                  </div>
                  <div className="quick-action" onClick={() => handleQuickClean("old_unread")} id="quick-old">
                    <div className="quick-action-icon green">📭</div>
                    <div className="quick-action-text">
                      <h4>Eski Okunmamışları Temizle</h4>
                      <p>{scanResult.stats.oldUnread} eski mail</p>
                    </div>
                  </div>
                  <div className="quick-action" onClick={() => handleQuickClean("subscription")} id="quick-sub">
                    <div className="quick-action-icon yellow">📰</div>
                    <div className="quick-action-text">
                      <h4>Abonelikleri Temizle</h4>
                      <p>{scanResult.stats.subscriptions} abonelik</p>
                    </div>
                  </div>
                </div>

                <div className="side-card">
                  <div className="side-card-title">👤 En Çok Gönderen</div>
                  {scanResult.topSenders.slice(0, 6).map((sender, i) => (
                    <div className="sender-item" key={i}>
                      <div className="sender-info">
                        <div className="sender-avatar">
                          {sender.name[0]?.toUpperCase() || "?"}
                        </div>
                        <div>
                          <div className="sender-name">{sender.name}</div>
                          <div className="sender-email">{sender.email}</div>
                        </div>
                      </div>
                      <span className="sender-count">{sender.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            )}

            {/* Tab Content: Reports */}
            {mainTab === "reports" && (
              <ReportsPanel
                stats={scanResult.stats}
                topSenders={scanResult.topSenders}
                emails={scanResult.emails}
              />
            )}

            {/* Tab Content: Subscriptions */}
            {mainTab === "subscriptions" && (
              <SubscriptionManager
                emails={scanResult.emails}
                onUnsubscribe={handleUnsubscribe}
                onBulkDelete={async (ids) => {
                  // Use simulation for subscription bulk delete too
                  const emails = scanResult.emails.filter((e) => ids.includes(e.id));
                  setSelectedIds(new Set(ids));
                  setSimulationEmails(emails);
                  setShowSimulation(true);
                }}
              />
            )}

            {/* Tab Content: Sender Trust */}
            {mainTab === "trust" && (
              <SenderTrust emails={scanResult.emails} />
            )}

            {/* Tab Content: Sender Profiles */}
            {mainTab === "profiles" && (
              <SenderProfiles
                emails={scanResult.emails}
                mutedSenders={mutedSenders}
                onMute={handleMute}
                onUnmute={handleUnmute}
                onBulkDelete={(ids) => {
                  const emails = scanResult.emails.filter((e) => ids.includes(e.id));
                  setSelectedIds(new Set(ids));
                  setSimulationEmails(emails);
                  setShowSimulation(true);
                }}
              />
            )}

            {/* Tab Content: Weekly Report */}
            {mainTab === "weekly" && (
              <WeeklyReport
                emails={scanResult.emails}
                actionHistory={actionHistory}
                totalTimeSaved={totalTimeSaved}
                totalCleaned={totalCleaned}
              />
            )}

            {/* Tab Content: Inbox Health */}
            {mainTab === "health" && (
              <InboxHealth
                stats={scanResult.stats}
                emails={scanResult.emails}
                totalTimeSaved={totalTimeSaved}
                totalCleaned={totalCleaned}
              />
            )}

            {/* Tab Content: AI Insights */}
            {mainTab === "ai" && (
              <AIInsights
                emails={scanResult.emails}
                stats={scanResult.stats}
              />
            )}

            {/* Tab Content: Smart Rules */}
            {mainTab === "rules" && (
              <SmartRules
                emails={scanResult.emails}
                actionHistory={actionHistory}
                mutedSenders={mutedSenders}
                onApplyRule={(rule: AutoRule) => {
                  if (rule.type === "auto_mute" && rule.senderEmail) {
                    handleMute(rule.senderEmail, "forever");
                  } else if (rule.type === "auto_clean" && rule.category) {
                    const targetEmails = scanResult.emails.filter((e) => e.category === rule.category && e.score >= 60);
                    if (targetEmails.length > 0) {
                      setSelectedIds(new Set(targetEmails.map((e) => e.id)));
                      setSimulationEmails(targetEmails);
                      setShowSimulation(true);
                    }
                  } else {
                    showToast(`Kural uygulandı: ${rule.name}`, "success");
                  }
                }}
              />
            )}

            {/* Tab Content: Undo Timeline */}
            {mainTab === "history" && (
              <UndoTimeline
                history={actionHistory}
                onUndo={handleTimelineUndo}
                loading={actionLoading}
              />
            )}
          </>
        )}

        {/* Initial empty state */}
        {!scanResult && !scanning && (
          <div className="empty-state" style={{ marginTop: 80 }}>
            <div className="empty-icon">🚀</div>
            <div className="empty-title">Gelen kutunuzu taramaya hazır</div>
            <div className="empty-desc">
              &ldquo;Gelen Kutusunu Tara&rdquo; butonuna tıklayarak başlayın
            </div>
          </div>
        )}
      </main>

      {/* Simulation Modal */}
      {showSimulation && (
        <SimulationModal
          emails={simulationEmails}
          onConfirm={handleConfirmedDelete}
          onCancel={() => { setShowSimulation(false); setSimulationEmails([]); }}
          loading={actionLoading}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className={`toast ${toast.type}`}>
          {toast.type === "success" && "✅ "}
          {toast.type === "error" && "❌ "}
          {toast.type === "info" && "ℹ️ "}
          {toast.message}
        </div>
      )}
    </div>
  );
}
