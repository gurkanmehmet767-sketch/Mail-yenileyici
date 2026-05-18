"use client";
import { useState, useEffect } from "react";

interface Schedule {
  id: string;
  category: string;
  day: string;
  time: string;
  enabled: boolean;
  label?: string;
}

const DAYS = [
  { value: "monday", label: "Pazartesi" },
  { value: "tuesday", label: "Salı" },
  { value: "wednesday", label: "Çarşamba" },
  { value: "thursday", label: "Perşembe" },
  { value: "friday", label: "Cuma" },
  { value: "saturday", label: "Cumartesi" },
  { value: "sunday", label: "Pazar" },
];

const CATEGORIES = [
  { value: "promotion", label: "📢 Promosyonlar" },
  { value: "social", label: "💬 Sosyal" },
  { value: "subscription", label: "📰 Abonelikler" },
  { value: "notification", label: "🔔 Bildirimler" },
  { value: "old_unread", label: "📭 Eski Okunmamış" },
  { value: "all", label: "🧹 Hepsi" },
];

export function AutoScheduler() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category: "promotion", day: "monday", time: "09:00" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/schedule")
      .then(r => r.json())
      .then(d => { setSchedules(d.schedules || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        const catLabel = CATEGORIES.find(c => c.value === form.category)?.label || form.category;
        const dayLabel = DAYS.find(d => d.value === form.day)?.label || form.day;
        setSchedules(prev => [...prev, {
          id: "new-" + Date.now(),
          ...form,
          enabled: true,
          label: `${catLabel} · ${dayLabel} ${form.time}`,
        }]);
        setShowForm(false);
        setForm({ category: "promotion", day: "monday", time: "09:00" });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (s: Schedule) => {
    setSchedules(prev => prev.map(x => x.id === s.id ? { ...x, enabled: !x.enabled } : x));
    await fetch("/api/schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...s, enabled: !s.enabled }),
    });
  };

  const handleDelete = async (id: string) => {
    setSchedules(prev => prev.filter(s => s.id !== id));
    await fetch("/api/schedule", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
  };

  return (
    <div className="scheduler-panel">
      <div className="scheduler-header">
        <div>
          <h3 className="scheduler-title">⏰ Otomatik Temizleme</h3>
          <p className="scheduler-desc">Belirlediğin gün ve saatte mailler otomatik temizlenir</p>
        </div>
        <button className="scheduler-add-btn" onClick={() => setShowForm(!showForm)}>
          {showForm ? "İptal" : "+ Zamanlama Ekle"}
        </button>
      </div>

      {showForm && (
        <div className="scheduler-form">
          <div className="scheduler-form-row">
            <label>Kategori</label>
            <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
              {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>
          <div className="scheduler-form-row">
            <label>Gün</label>
            <select value={form.day} onChange={e => setForm(f => ({ ...f, day: e.target.value }))}>
              {DAYS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
            </select>
          </div>
          <div className="scheduler-form-row">
            <label>Saat</label>
            <input type="time" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} />
          </div>
          <button className="scheduler-save-btn" onClick={handleSave} disabled={saving}>
            {saving ? "Kaydediliyor..." : "💾 Kaydet"}
          </button>
        </div>
      )}

      {loading ? (
        <div className="scheduler-loading">Yükleniyor...</div>
      ) : schedules.length === 0 ? (
        <div className="scheduler-empty">
          <div style={{ fontSize: 32, marginBottom: 8 }}>📅</div>
          <div>Henüz zamanlama yok</div>
          <div style={{ fontSize: 12, opacity: 0.6, marginTop: 4 }}>Yukarıdan bir zamanlama ekleyin</div>
        </div>
      ) : (
        <div className="scheduler-list">
          {schedules.map(s => {
            const catLabel = CATEGORIES.find(c => c.value === s.category)?.label || s.category;
            const dayLabel = DAYS.find(d => d.value === s.day)?.label || s.day;
            return (
              <div key={s.id} className={`scheduler-item ${s.enabled ? "active" : "inactive"}`}>
                <div className="scheduler-item-info">
                  <span className="scheduler-cat">{catLabel}</span>
                  <span className="scheduler-time">📅 {dayLabel} — 🕐 {s.time}</span>
                </div>
                <div className="scheduler-item-actions">
                  <label className="toggle-switch">
                    <input type="checkbox" checked={s.enabled} onChange={() => handleToggle(s)} />
                    <span className="toggle-slider" />
                  </label>
                  <button className="scheduler-delete" onClick={() => handleDelete(s.id)}>🗑️</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
