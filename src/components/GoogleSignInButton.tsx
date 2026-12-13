"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth, type AuthUser, type RecentReading } from "./AuthProvider";
import { useAppLocale } from "@/components/LocaleProvider";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export default function GoogleSignInButton({ size = "medium" }: { size?: "medium" | "large" }) {
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const { setSessionData, setAuthError } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  const { locale } = useAppLocale();
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";

  useEffect(() => {
    if (!clientId || !buttonRef.current) return;

    let cancelled = false;
    const renderGoogleButton = () => {
      if (cancelled || !buttonRef.current || !window.google?.accounts?.id) return;
      buttonRef.current.innerHTML = "";
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (!response.credential) {
            setAuthError(locale === "ta" ? "Google உள்நுழைவுத் தகவல் கிடைக்கவில்லை." : "Google sign-in information was not received.");
            return;
          }
          setSigningIn(true);
          setAuthError("");
          try {
            const res = await fetch("/api/auth/google", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ credential: response.credential }),
            });
            const data = (await res.json()) as {
              user?: AuthUser;
              recentReadings?: RecentReading[];
              error?: string;
              code?: string;
            };
            if (!res.ok || !data.user) {
              if (data.code === "Google token audience mismatch.") {
                setAuthError(locale === "ta"
                  ? "Google Client ID பொருந்தவில்லை. Vercel மற்றும் Google Cloud அமைப்புகளைச் சரிபார்க்கவும்."
                  : "Google Client ID mismatch. Check the Vercel and Google Cloud settings.");
              } else if (data.code === "Google email is not verified.") {
                setAuthError(locale === "ta"
                  ? "Google கணக்கு மின்னஞ்சல் உறுதிப்படுத்தப்படவில்லை."
                  : "Your Google account email is not verified.");
              } else {
                setAuthError(data.error ?? (locale === "ta" ? "Google உள்நுழைவு தோல்வியடைந்தது." : "Google sign-in failed."));
              }
              return;
            }
            setSessionData(data.user, data.recentReadings ?? []);
          } catch {
            setAuthError(locale === "ta" ? "Google உள்நுழைவில் பிழை ஏற்பட்டது. மீண்டும் முயலுங்கள்." : "Google sign-in failed. Please try again.");
          } finally {
            setSigningIn(false);
          }
        },
      });
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: "outline",
        size,
        shape: "pill",
        text: "signin_with",
        locale,
      });
    };

    if (window.google?.accounts?.id) {
      renderGoogleButton();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]');
    const script = existingScript ?? document.createElement("script");
    if (!existingScript) {
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", renderGoogleButton);
    return () => {
      cancelled = true;
      script.removeEventListener("load", renderGoogleButton);
    };
  }, [clientId, locale, setAuthError, setSessionData, size]);

  if (!clientId) {
    return (
      <span className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
        {locale === "ta" ? "Google Client ID இல்லை" : "Google Client ID is missing"}
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-2">
      <div ref={buttonRef} className={signingIn ? "pointer-events-none opacity-60" : ""} />
      {signingIn && <span className="text-xs font-medium text-[#237b58]">உள்நுழைகிறது…</span>}
    </div>
  );
}
