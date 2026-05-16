"use client";

import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend,
} from "recharts";

interface ReportProps {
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
  emails: any[];
}

const COLORS = {
  promotion: "#ff922b",
  social: "#339af0",
  subscription: "#cc5de8",
  notification: "#ffd43b",
  old_unread: "#868e96",
  duplicate_sender: "#20c997",
  important: "#6c5ce7",
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "#1a1a2e",
      border: "1px solid rgba(255,255,255,0.1)",
      borderRadius: 10,
      padding: "10px 14px",
      fontSize: 13,
    }}>
      <p style={{ color: "#f0f0f5", fontWeight: 600, marginBottom: 4 }}>{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: <strong>{p.value}</strong>
        </p>
      ))}
    </div>
  );
};

export function ReportsPanel({ stats, topSenders, emails }: ReportProps) {
  // Category distribution for pie chart
  const pieData = [
    { name: "Promosyon", value: stats.promotions, color: COLORS.promotion },
    { name: "Sosyal", value: stats.social, color: COLORS.social },
    { name: "Abonelik", value: stats.subscriptions, color: COLORS.subscription },
    { name: "Bildirim", value: stats.notifications, color: COLORS.notification },
    { name: "Eski", value: stats.oldUnread, color: COLORS.old_unread },
    { name: "Tekrar", value: stats.duplicateSender, color: COLORS.duplicate_sender },
    { name: "Önemli", value: stats.important, color: COLORS.important },
  ].filter((d) => d.value > 0);

  // Top senders bar chart
  const senderBarData = topSenders.slice(0, 8).map((s) => ({
    name: s.name.length > 12 ? s.name.slice(0, 12) + "…" : s.name,
    count: s.count,
  }));

  // Time distribution - group emails by relative time
  const timeData = getTimeDistribution(emails);

  // Savings calculation
  const avgEmailSizeKB = 75;
  const cleanableSize = stats.cleanable * avgEmailSizeKB;
  const savedMinutes = Math.round(stats.cleanable * 0.3);
  const co2Saved = (cleanableSize / 1024 / 1024 * 0.2).toFixed(2);

  return (
    <div className="reports-panel">
      <div className="reports-grid">
        {/* Category Pie Chart */}
        <div className="report-card">
          <h3 className="report-title">📊 Kategori Dağılımı</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value: string) => (
                    <span style={{ color: "#8888a0", fontSize: 11 }}>{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Senders Bar */}
        <div className="report-card">
          <h3 className="report-title">👤 En Çok Gönderen</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={senderBarData} layout="vertical" margin={{ left: 10 }}>
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={90}
                  tick={{ fill: "#8888a0", fontSize: 11 }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" name="Mail" fill="#6c5ce7" radius={[0, 6, 6, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Time Distribution */}
        <div className="report-card report-card-wide">
          <h3 className="report-title">📈 Zaman Dağılımı</h3>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={timeData}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6c5ce7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6c5ce7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" tick={{ fill: "#8888a0", fontSize: 11 }} />
                <YAxis hide />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Mail"
                  stroke="#6c5ce7"
                  fill="url(#areaGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Savings Report */}
        <div className="report-card report-card-wide">
          <h3 className="report-title">💡 Tasarruf Raporu</h3>
          <div className="savings-grid">
            <div className="saving-item">
              <div className="saving-icon">🗑️</div>
              <div className="saving-value">{stats.cleanable}</div>
              <div className="saving-label">Temizlenebilir Mail</div>
            </div>
            <div className="saving-item">
              <div className="saving-icon">💾</div>
              <div className="saving-value">
                {cleanableSize > 1024 ? (cleanableSize / 1024).toFixed(1) + " MB" : cleanableSize + " KB"}
              </div>
              <div className="saving-label">Kazanılacak Alan</div>
            </div>
            <div className="saving-item">
              <div className="saving-icon">⏰</div>
              <div className="saving-value">{savedMinutes} dk</div>
              <div className="saving-label">Tasarruf Edilen Süre</div>
            </div>
            <div className="saving-item">
              <div className="saving-icon">🌱</div>
              <div className="saving-value">{co2Saved} g</div>
              <div className="saving-label">CO₂ Tasarrufu</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function getTimeDistribution(emails: any[]) {
  const buckets: Record<string, number> = {
    "Bugün": 0,
    "Dün": 0,
    "Bu Hafta": 0,
    "Geçen Hafta": 0,
    "Bu Ay": 0,
    "1-3 Ay": 0,
    "3+ Ay": 0,
  };

  const now = Date.now();
  for (const e of emails) {
    const d = new Date(e.date).getTime();
    const days = (now - d) / (1000 * 60 * 60 * 24);
    if (days < 1) buckets["Bugün"]++;
    else if (days < 2) buckets["Dün"]++;
    else if (days < 7) buckets["Bu Hafta"]++;
    else if (days < 14) buckets["Geçen Hafta"]++;
    else if (days < 30) buckets["Bu Ay"]++;
    else if (days < 90) buckets["1-3 Ay"]++;
    else buckets["3+ Ay"]++;
  }

  return Object.entries(buckets).map(([label, count]) => ({ label, count }));
}
