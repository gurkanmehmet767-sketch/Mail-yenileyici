"use client";

import { Aurora } from "./Aurora";
import { ShinyText } from "./ShinyText";
import TiltedCard from "./TiltedCard";

export function LoginPage({
  onSignIn,
  onDemoSignIn,
}: {
  onSignIn: () => void;
  onDemoSignIn: () => void;
}) {
  const features = [
    { icon: "🔍", title: "Akıllı Tarama", desc: "Tüm maillerinizi kategorize eder" },
    { icon: "🗑️", title: "Toplu Silme", desc: "Tek tuşla gereksiz mailleri temizle" },
    { icon: "📊", title: "Detaylı Rapor", desc: "Mail alışkanlıklarınızı analiz et" },
    { icon: "🔒", title: "Güvenli", desc: "Silinen mailler çöp kutusuna taşınır" },
  ];

  return (
    <div className="login-page aurora-wrapper">
      {/* React Bits: Aurora animated background */}
      <Aurora colorStops={["#6c5ce7", "#a29bfe", "#cc5de8"]} blend={0.6} amplitude={1.2} speed={0.6} />

      <div className="login-container" style={{ position: "relative", zIndex: 1 }}>
        <div className="login-logo">📧</div>

        {/* React Bits: ShinyText animated title */}
        <h1 className="login-title" style={{ background: "none", WebkitTextFillColor: "unset", color: "unset" }}>
          <ShinyText text="Mail Yenileyici" speed={4} />
        </h1>

        <p className="login-subtitle">
          Gmail hesabınızı analiz edin, gereksiz mailleri tespit edin
          <br />
          ve tek tuşla temizleyin.
        </p>

        <button className="login-btn" onClick={onSignIn} id="google-signin-btn">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Google ile Giriş Yap
        </button>

        <button
          className="login-btn secondary"
          onClick={onDemoSignIn}
          id="demo-signin-btn"
          style={{ marginTop: "12px", background: "rgba(255,255,255,0.04)", color: "var(--text-primary)", border: "1px solid var(--border)" }}
        >
          🚀 Demo Sürümünü Dene
        </button>

        {/* React Bits: TiltedCard feature grid */}
        <div className="login-features" style={{ gap: "16px" }}>
          {features.map((f) => (
            <TiltedCard
              key={f.title}
              containerHeight="140px"
              containerWidth="100%"
              imageHeight="140px"
              imageWidth="100%"
              rotateAmplitude={10}
              scaleOnHover={1.05}
              showMobileWarning={false}
              showTooltip={true}
              captionText={f.title}
              displayOverlayContent={true}
              overlayContent={
                <div style={{ textAlign: "center", padding: "16px", color: "white" }}>
                  <div style={{ fontSize: "28px", marginBottom: "8px" }}>{f.icon}</div>
                  <h4 style={{ fontSize: "14px", fontWeight: 700, margin: "0 0 4px" }}>{f.title}</h4>
                  <p style={{ fontSize: "12px", margin: 0, opacity: 0.8 }}>{f.desc}</p>
                </div>
              }
            />
          ))}
        </div>
      </div>
    </div>
  );
}
