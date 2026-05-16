"use client";

import { Aurora } from "./Aurora";
import { ShinyText } from "./ShinyText";

export function LoginPage({
  onSignIn,
  onDemoSignIn,
}: {
  onSignIn: () => void;
  onDemoSignIn: () => void;
}) {
  return (
    <div className="login-page aurora-wrapper">
      {/* React Bits: Aurora animated background */}
      <Aurora
        colorStops={["#6c5ce7", "#a29bfe", "#cc5de8"]}
        blend={0.6}
        amplitude={1.2}
        speed={0.6}
      />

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

        <div className="login-features">
          <div className="login-feature">
            <div className="login-feature-icon">🔍</div>
            <h4>Akıllı Tarama</h4>
            <p>Tüm maillerinizi kategorize eder</p>
          </div>
          <div className="login-feature">
            <div className="login-feature-icon">🗑️</div>
            <h4>Toplu Silme</h4>
            <p>Tek tuşla gereksiz mailleri temizleyin</p>
          </div>
          <div className="login-feature">
            <div className="login-feature-icon">📊</div>
            <h4>Detaylı Rapor</h4>
            <p>Mail alışkanlıklarınızı analiz edin</p>
          </div>
          <div className="login-feature">
            <div className="login-feature-icon">🔒</div>
            <h4>Güvenli</h4>
            <p>Silinen mailler çöp kutusuna taşınır</p>
          </div>
        </div>
      </div>
    </div>
  );
}
