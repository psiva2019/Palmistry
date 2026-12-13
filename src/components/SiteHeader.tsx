"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAppLocale } from "@/components/LocaleProvider";

export default function SiteHeader() {
  const pathname = usePathname();
  const { locale, setLocale } = useAppLocale();
  const navLinks = locale === "ta"
    ? [
        { href: "/", label: "முகப்பு" },
        { href: "/help", label: "உதவி" },
        { href: "/about", label: "பற்றி" },
      ]
    : [
        { href: "/", label: "Home" },
        { href: "/help", label: "Help" },
        { href: "/about", label: "About" },
      ];
  const [theme, setTheme] = useState<"light" | "black">("light");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("palmistry-theme");
    const nextTheme = saved === "black" ? "black" : "light";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (!settingsRef.current?.contains(event.target as Node)) setSettingsOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [settingsOpen]);

  const selectTheme = (nextTheme: "light" | "black") => {
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem("palmistry-theme", nextTheme);
  };

  return (
    <header className="sticky top-0 z-20 border-b border-[#e8e4da]/80 bg-[#faf8f3]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-8 sm:py-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-6">
          <Link href="/" className="flex shrink-0 items-center gap-2 font-extrabold text-[#15583d]" aria-label={locale === "ta" ? "கைரேகை முகப்புப் பக்கம்" : "Palmistry home"}>
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e8f1e8] text-xl">✳</span>
            <span className="hidden sm:inline">கைரேகை</span>
          </Link>
          <nav aria-label={locale === "ta" ? "முதன்மை வழிசெலுத்தல்" : "Primary navigation"} className="flex min-w-0 items-center gap-0.5 sm:gap-2">
            {navLinks.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "bg-[#237b58] px-2 text-white sm:px-3"
                      : "px-1.5 text-[#41483f] hover:bg-[#e8f1e8] hover:text-[#15583d] sm:px-3"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div ref={settingsRef} className="relative">
            <button
              type="button"
              onClick={() => setSettingsOpen((open) => !open)}
              className="grid h-9 w-9 place-items-center rounded-full border border-[#dce4d9] bg-white text-base text-[#41483f] transition hover:bg-[#e8f1e8]"
              aria-label={locale === "ta" ? "செயலி அமைப்புகள்" : "App settings"}
              aria-expanded={settingsOpen}
            >
              ⚙
            </button>
            {settingsOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-[#dce4d9] bg-white p-3 shadow-lg">
                <p className="mb-2 text-xs font-bold text-[#15583d]">{locale === "ta" ? "அமைப்புகள்" : "Settings"}</p>
                <p className="mb-2 text-[11px] text-[#6d7268]">{locale === "ta" ? "மொழி" : "Language"}</p>
                <div className="mb-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLocale("en")}
                    className={`rounded-xl border px-2 py-2 text-xs font-bold ${locale === "en" ? "border-[#237b58] bg-[#e8f1e8] text-[#15583d]" : "border-[#dce4d9] text-[#41483f]"}`}
                    aria-pressed={locale === "en"}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLocale("ta")}
                    className={`rounded-xl border px-2 py-2 text-xs font-bold ${locale === "ta" ? "border-[#237b58] bg-[#e8f1e8] text-[#15583d]" : "border-[#dce4d9] text-[#41483f]"}`}
                    aria-pressed={locale === "ta"}
                  >
                    தமிழ்
                  </button>
                </div>
                <p className="mb-2 text-[11px] text-[#6d7268]">{locale === "ta" ? "தோற்றம்" : "Theme"}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => selectTheme("light")}
                    className={`rounded-xl border px-2 py-2 text-xs font-bold ${theme === "light" ? "border-[#237b58] bg-[#e8f1e8] text-[#15583d]" : "border-[#dce4d9] text-[#41483f]"}`}
                    aria-pressed={theme === "light"}
                  >
                    ☀️ Light
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTheme("black")}
                    className={`rounded-xl border px-2 py-2 text-xs font-bold ${theme === "black" ? "border-[#237b58] bg-[#e8f1e8] text-[#15583d]" : "border-[#dce4d9] text-[#41483f]"}`}
                    aria-pressed={theme === "black"}
                  >
                    🌑 Black
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
