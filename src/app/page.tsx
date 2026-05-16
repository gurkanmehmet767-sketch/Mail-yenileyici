"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import { useState, useCallback } from "react";
import { Dashboard } from "@/components/Dashboard";
import { LoginPage } from "@/components/LoginPage";

export default function Home() {
  const { data: session, status } = useSession();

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
        onSignIn={() => signIn("google")} 
        onDemoSignIn={() => signIn("demo", { callbackUrl: "/" })} 
      />
    );
  }

  return <Dashboard session={session} onSignOut={() => signOut()} />;
}
