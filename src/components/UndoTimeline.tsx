"use client";

import { useState } from "react";

export interface ActionRecord {
  id: string;
  timestamp: number;
  type: "trash" | "untrash";
  emailCount: number;
  emailIds: string[];
  categories: Record<string, number>;
  status: "active" | "undone";
  storageMB: string;
  timeSavedMin: number;
}

interface UndoTimelineProps {
  history: ActionRecord[];
  onUndo: (record: ActionRecord) => void;
  loading: boolean;
}

const CATEGORY_LABELS: Record<string, string> = {
  promotion: "Promosyon", social: "Sosyal", subscription: "Abonelik",
  notification: "Bildirim", old_unread: "Eski", duplicate_sender: "Tekrar",
  important: "Önemli", unknown: "Diğer",
};

export function UndoTimeline({ history, onUndo, loading }: UndoTimelineProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const totalDeleted = history.filter((h) => h.status === "active" && h.type === "trash").reduce((a, h) => a + h.emailCount, 0);
  const totalUndone = history.filter((h) => h.status === "undone").reduce((a, h) => a + h.emailCount, 0);
  const totalTimeSaved = history.filter((h) => h.status === "active").reduce((a, h) => a + h.timeSavedMin, 0);

  const grouped = groupByDate(history);

  return (
    <div className="undo-panel">
      <div className="undo-header">
        <div>
          <h3 className="undo-title">🛡️ Güvenlik Geçmişi</h3>
          <p className="undo-desc">30 günlük işlem geçmişi · Tek tıkla geri al</p>
        </div>
      </div>

      <div className="undo-stats">
        <div className="undo-stat">
          <div className="undo-stat-value">{totalDeleted}</div>
          <div className="undo-stat-label">Silinen</div>
        </div>
        <div className="undo-stat">
          <div className="undo-stat-value">{totalUndone}</div>
          <div className="undo-stat-label">Geri Alınan</div>
        </div>
        <div className="undo-stat">
          <div className="undo-stat-value">{totalTimeSaved} dk</div>
          <div className="undo-stat-label">Tasarruf</div>
        </div>
        <div className="undo-stat">
          <div className="undo-stat-value">{history.length}</div>
          <div className="undo-stat-label">Toplam İşlem</div>
        </div>
      </div>

      <div className="undo-timeline">
        {history.length === 0 ? (
          <div className="empty-state" style={{ padding: 60 }}>
            <div className="empty-icon">🛡️</div>
            <div className="empty-title">Henüz işlem geçmişi yok</div>
            <div className="empty-desc">Mail sildiğinizde burada görünecek ve geri alabileceksiniz</div>
          </div>
        ) : (
          Object.entries(grouped).map(([dateLabel, records]) => (
            <div key={dateLabel} className="undo-group">
              <div className="undo-date-label">{dateLabel}</div>
              {records.map((record) => (
                <div key={record.id} className={`undo-item ${record.status}`} onClick={() => setExpandedId(expandedId === record.id ? null : record.id)}>
                  <div className="undo-item-dot">
                    {record.status === "undone" ? "✅" : record.type === "trash" ? "🗑️" : "📦"}
                  </div>
                  <div className="undo-item-content">
                    <div className="undo-item-top">
                      <span className="undo-item-action">
                        {record.type === "trash" ? `${record.emailCount} mail silindi` : `${record.emailCount} mail geri alındı`}
                      </span>
                      <span className="undo-item-time">{formatTime(record.timestamp)}</span>
                    </div>
                    <div className="undo-item-cats">
                      {Object.entries(record.categories).map(([cat, count]) => (
                        <span key={cat} className={`undo-cat-badge ${cat}`}>
                          {CATEGORY_LABELS[cat] || cat}({count})
                        </span>
                      ))}
                    </div>
                    {expandedId === record.id && (
                      <div className="undo-item-details">
                        <div className="undo-detail-row"><span>💾 Alan:</span><span>{record.storageMB} MB</span></div>
                        <div className="undo-detail-row"><span>⏰ Süre:</span><span>{record.timeSavedMin} dk</span></div>
                        <div className="undo-detail-row"><span>📧 Mail:</span><span>{record.emailCount}</span></div>
                      </div>
                    )}
                    {record.status === "active" && record.type === "trash" && (
                      <button className="undo-action-btn" onClick={(e) => { e.stopPropagation(); onUndo(record); }} disabled={loading}>
                        {loading ? "İşleniyor..." : "↩️ Geri Al"}
                      </button>
                    )}
                    {record.status === "undone" && (
                      <span className="undo-status-badge">✅ Geri Alındı</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function groupByDate(records: ActionRecord[]): Record<string, ActionRecord[]> {
  const groups: Record<string, ActionRecord[]> = {};
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const yesterday = today - 86400000;

  for (const record of records) {
    const rd = new Date(record.timestamp);
    const day = new Date(rd.getFullYear(), rd.getMonth(), rd.getDate()).getTime();
    let label: string;
    if (day >= today) label = "Bugün";
    else if (day >= yesterday) label = "Dün";
    else {
      const diff = Math.floor((today - day) / 86400000);
      label = diff < 7 ? `${diff} gün önce` : rd.toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
    }
    if (!groups[label]) groups[label] = [];
    groups[label].push(record);
  }
  return groups;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}
