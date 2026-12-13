"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import GoogleSignInButton from "./GoogleSignInButton";

const NAV_LINKS = [
  { href: "/", label: "முகப்பு" },
  { href: "/help", label: "உதவி" },
  { href: "/about", label: "பற்றி" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const { user, loading, authError, logout } = useAuth();

  return (
    <header className="sticky top-0 z-20 border-b border-[#e8e4da]/80 bg-[#faf8f3]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
        <div className="flex items-center gap-4 sm:gap-6">
          <Link href="/" className="flex items-center gap-2 font-extrabold text-[#15583d]" aria-label="கைரேகை முகப்புப் பக்கம்">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#e8f1e8] text-xl">✳</span>
            <span>கைரேகை</span>
          </Link>
          <nav aria-label="முதன்மை வழிசெலுத்தல்" className="flex items-center gap-1 sm:gap-2">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "bg-[#237b58] text-white"
                      : "text-[#41483f] hover:bg-[#e8f1e8] hover:text-[#15583d]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {loading ? (
            <span className="rounded-full border border-[#dce4d9] bg-white px-3 py-1.5 text-xs text-[#6d7268]">
              சரிபார்க்கிறது…
            </span>
          ) : user ? (
            <div className="flex items-center gap-2 rounded-full border border-[#dce4d9] bg-white py-1 pl-1.5 pr-3">
              {user.picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.picture} alt={user.name} className="h-7 w-7 rounded-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[#e8f1e8] text-xs font-bold text-[#15583d]">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="hidden text-left sm:block">
                <p className="max-w-28 truncate text-xs font-bold text-[#15583d]">{user.name}</p>
                <p className="text-[10px] text-[#6d7268]">வாசிப்புகள்: {user.readingCount}</p>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                className="ml-1 rounded-full bg-[#f3f5ef] px-2.5 py-1 text-[11px] font-semibold text-[#41483f] transition hover:bg-[#e5ebe0]"
              >
                வெளியேறு
              </button>
            </div>
          ) : (
            <GoogleSignInButton size="medium" />
          )}
        </div>
      </div>
      {authError && (
        <div className="border-t border-red-200 bg-red-50 px-4 py-2 text-center text-xs font-medium text-red-800">
          {authError}
        </div>
      )}
    </header>
  );
}
