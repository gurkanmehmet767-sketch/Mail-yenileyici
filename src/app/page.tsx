"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Dashboard } from "@/components/Dashboard";
import { LoginPage } from "@/components/LoginPage";

function HomeContent() {
  const { data: session, status } = useSession();
  const searchParams = useSearchParams();
  const authError = searchParams.get("error");

  if (status === "loading") {
    return (
      <div className="login-page">
        <div className="loading-overlay">
          <div className="spinner" />
          <p className="loading-text">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <LoginPage
        onSignIn={() => signIn("google", { callbackUrl: "/" })}
        onDemoSignIn={() => signIn("demo", { callbackUrl: "/" })}
        error={authError ? "Giriş yapılamadı. Lütfen tekrar deneyin veya Demo ile giriş yapın." : undefined}
      />
    );
  }

  return <Dashboard session={session} onSignOut={() => signOut()} />;
}

export default function Home() {
  return (
    <Suspense fallback={
      <div className="login-page">
        <div className="loading-overlay">
          <div className="spinner" />
          <p className="loading-text">Yükleniyor...</p>
        </div>
      </div>
    }>
      <HomeContent />
    </Suspense>
  );
}
