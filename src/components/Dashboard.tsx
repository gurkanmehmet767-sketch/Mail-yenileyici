"use client";

import { useState, useCallback, useEffect, useRef } from "react";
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
import { AutoScheduler } from "@/components/AutoScheduler";
import { SpotlightCard } from "@/components/SpotlightCard";
import { ShinyButton } from "@/components/ShinyButton";
import dynamic from "next/dynamic";
const GradientBlinds = dynamic(() => import("@/components/GradientBlinds").then(m => m.GradientBlinds), { ssr: false });
import { GooeyNav } from "@/components/GooeyNav";
import { Dock, type DockItemData } from "@/components/Dock";
import { Inbox, BarChart3, Newspaper, Shield, UserCircle, CalendarDays, Brain, Bot, HeartPulse, Undo2, Clock } from "lucide-react";
import { EMAIL_CATEGORIES, CATEGORY_LABELS } from "@/lib/constants";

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
  const [mainTab, setMainTab] = useState<"inbox" | "reports" | "subscriptions" | "trust" | "health" | "history" | "profiles" | "weekly" | "ai" | "rules" | "schedule">("inbox");

  // Feature: Dark/Light Mode
  const [darkMode, setDarkMode] = useState(true);

  // Feature: Toplu Etiketleme (handlers added after showToast below)
  const [showLabelMenu, setShowLabelMenu] = useState(false);
  const labelMenuRef = useRef<HTMLDivElement>(null);
  const QUICK_LABELS = [
    { id: "STARRED", name: "⭐ Yıldızlı" },
    { id: "IMPORTANT", name: "🔴 Önemli" },
    { id: "CATEGORY_PERSONAL", name: "👤 Kişisel" },
  ];
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  // Feature: Search & Filter
  const [searchQuery, setSearchQuery] = useState("");

  // Feature: Mail Preview
  const [previewEmail, setPreviewEmail] = useState<EmailMessage | null>(null);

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

  // Feature: Toplu Etiketleme handlers (after showToast)
  const handleBulkLabel = useCallback(async (labelId: string) => {
    if (selectedIds.size === 0) return;
    setShowLabelMenu(false);
    const ids = Array.from(selectedIds);
    try {
      await fetch("/api/emails/label", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageIds: ids, labelId, action: "add" }),
      });
      showToast(`${ids.length} maile etiket eklendi`, "success");
    } catch {
      showToast("Etiketleme başarısız", "error");
    }
  }, [selectedIds, showToast]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (labelMenuRef.current && !labelMenuRef.current.contains(e.target as Node)) {
        setShowLabelMenu(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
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

  // Auto-scan on mount
  useEffect(() => {
    handleScan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    if (activeCategory !== "all" && e.category !== activeCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        e.from.toLowerCase().includes(q) ||
        e.fromEmail.toLowerCase().includes(q) ||
        (e.subject || "").toLowerCase().includes(q)
      );
    }
    return true;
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
          <span className="header-title">Mail Yenileyici</span>
        </div>
        <div className="header-right">
          {/* Time Saved Badge */}
          {scanResult && (
            <div className="header-badge inbox-score-badge" title="Gelen kutusu temizlik skoru" onClick={() => setMainTab("health")} style={{cursor:"pointer"}}>
              <span className="header-badge-icon">
                {Math.round((1 - scanResult.stats.cleanable / Math.max(scanResult.stats.total, 1)) * 100) >= 70 ? "✅" : Math.round((1 - scanResult.stats.cleanable / Math.max(scanResult.stats.total, 1)) * 100) >= 40 ? "⚠️" : "🔴"}
              </span>
              <span className="header-badge-text">
                %{Math.round((1 - scanResult.stats.cleanable / Math.max(scanResult.stats.total, 1)) * 100)} temiz
              </span>
            </div>
          )}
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
          <button className="theme-toggle" onClick={() => setDarkMode(!darkMode)} title={darkMode ? "Açık tema" : "Koyu tema"}>
            {darkMode ? "☀️" : "🌙"}
          </button>
          <button className="header-signout" onClick={onSignOut} id="signout-btn">
            Çıkış
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        {/* Stats + Tabs */}
        {scanResult && (
          <>
            {/* Main Navigation Dock */}
            <div className="dock-wrapper">
              <Dock
                items={[
                  { icon: <Inbox size={22} />, label: "Gelen Kutusu", onClick: () => setMainTab("inbox"), className: mainTab === "inbox" ? "dock-active" : "" },
                  { icon: <BarChart3 size={22} />, label: "Raporlar", onClick: () => setMainTab("reports"), className: mainTab === "reports" ? "dock-active" : "" },
                  { icon: <Newspaper size={22} />, label: "Abonelikler", onClick: () => setMainTab("subscriptions"), className: mainTab === "subscriptions" ? "dock-active" : "" },
                  { icon: <Shield size={22} />, label: "Güven", onClick: () => setMainTab("trust"), className: mainTab === "trust" ? "dock-active" : "" },
                  { icon: <UserCircle size={22} />, label: "Profiller", onClick: () => setMainTab("profiles"), className: mainTab === "profiles" ? "dock-active" : "" },
                  { icon: <CalendarDays size={22} />, label: "Haftalık", onClick: () => setMainTab("weekly"), className: mainTab === "weekly" ? "dock-active" : "" },
                  { icon: <Brain size={22} />, label: "AI", onClick: () => setMainTab("ai"), className: mainTab === "ai" ? "dock-active" : "" },
                  { icon: <Bot size={22} />, label: "Kurallar", onClick: () => setMainTab("rules"), className: mainTab === "rules" ? "dock-active" : "" },
                  { icon: <HeartPulse size={22} />, label: "Sağlık", onClick: () => setMainTab("health"), className: mainTab === "health" ? "dock-active" : "" },
                  { icon: <Undo2 size={22} />, label: "Geçmiş", onClick: () => setMainTab("history"), className: mainTab === "history" ? "dock-active" : "" },
                  { icon: <Clock size={22} />, label: "Zamanlama", onClick: () => setMainTab("schedule"), className: mainTab === "schedule" ? "dock-active" : "" },
                ]}
                panelHeight={68}
                magnification={70}
                distance={200}
                spring={{ mass: 0.15, stiffness: 100, damping: 20 }}
              />
            </div>

            {/* Tab Content: Inbox */}
            {mainTab === "inbox" && (
            <div className="content-grid">
              <div className="email-panel">
                <div className="panel-header">
                  <span className="panel-title">Mailler</span>
                  <span className="panel-count">{filteredEmails.length}</span>
                </div>

                {/* Search Bar */}
                <div className="search-bar-wrapper">
                  <span className="search-icon">🔍</span>
                  <input
                    className="search-bar"
                    type="text"
                    placeholder="Gönderici, konu ara..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button className="search-clear" onClick={() => setSearchQuery("")}>✕</button>
                  )}
                </div>

                <GooeyNav
                  items={EMAIL_CATEGORIES.map(cat => ({ label: cat.label, id: cat.key }))}
                  activeId={activeCategory}
                  onTabChange={(id) => { setActiveCategory(id); setSelectedIds(new Set()); }}
                  animationTime={600}
                  particleCount={15}
                  particleDistances={[90, 10]}
                  particleR={100}
                  timeVariance={300}
                  colors={[1, 2, 3, 1, 2, 3, 1, 4]}
                />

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
                        <ShinyButton
                          variant="danger"
                          onClick={handleBulkDeleteRequest}
                          disabled={actionLoading}
                          id="bulk-delete-btn"
                        >
                          {actionLoading ? "İşleniyor..." : `🗑️ Sil (${selectedIds.size})`}
                        </ShinyButton>
                        <ShinyButton
                          variant="info"
                          onClick={handleMarkRead}
                          disabled={actionLoading}
                          id="bulk-mark-read-btn"
                        >
                          ✅ Okundu
                        </ShinyButton>
                        <ShinyButton
                          variant="success"
                          onClick={handleArchive}
                          disabled={actionLoading}
                          id="bulk-archive-btn"
                        >
                          📁 Arşivle
                        </ShinyButton>
                        <div className="label-menu-wrapper" ref={labelMenuRef}>
                          <ShinyButton
                            variant="accent"
                            onClick={() => setShowLabelMenu(!showLabelMenu)}
                            disabled={actionLoading}
                          >
                            🏷️ Etiketle
                          </ShinyButton>
                          {showLabelMenu && (
                            <div className="label-dropdown">
                              {QUICK_LABELS.map(l => (
                                <button key={l.id} className="label-option" onClick={() => handleBulkLabel(l.id)}>
                                  {l.name}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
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
                        className={`email-item ${selectedIds.has(email.id) ? "selected" : ""} ${previewEmail?.id === email.id ? "previewing" : ""}`}
                        onClick={() => setPreviewEmail(previewEmail?.id === email.id ? null : email)}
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
                {/* Mail Preview Panel */}
                {previewEmail && (
                  <div className="email-preview-card">
                    <div className="preview-header">
                      <span className="preview-title">📧 Mail Önizleme</span>
                      <button className="preview-close" onClick={() => setPreviewEmail(null)}>✕</button>
                    </div>
                    <div className="preview-sender-row">
                      <div className="preview-avatar">{previewEmail.from[0]?.toUpperCase() || "?"}</div>
                      <div>
                        <div className="preview-from">{previewEmail.from}</div>
                        <div className="preview-email-addr">{previewEmail.fromEmail}</div>
                      </div>
                    </div>
                    <div className="preview-subject">{previewEmail.subject || "(Konu yok)"}</div>
                    <div className="preview-date">{formatDate(previewEmail.date)}</div>
                    <div className="preview-snippet">{previewEmail.snippet}</div>
                    <div className="preview-meta">
                      <span className={`email-badge ${previewEmail.category}`}>
                        {CATEGORY_LABELS[previewEmail.category] || previewEmail.category}
                      </span>
                      <span className="preview-score">Skor: %{previewEmail.score}</span>
                    </div>
                    <div className="preview-actions">
                      <button className="preview-btn danger" onClick={() => { toggleSelect(previewEmail.id); setPreviewEmail(null); }}>
                        🗑️ Sil
                      </button>
                      {previewEmail.hasUnsubscribe && (
                        <button className="preview-btn warning" onClick={() => { handleUnsubscribe(previewEmail.fromEmail); setPreviewEmail(null); }}>
                          🚫 Abonelikten Çık
                        </button>
                      )}
                    </div>
                  </div>
                )}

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

            {mainTab === "schedule" && <AutoScheduler />}
          </>
        )}

        {/* Initial empty state */}
        {!scanResult && !scanning && (
          <div className="empty-state" style={{ marginTop: 80 }}>
            <div className="empty-icon">📧</div>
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
