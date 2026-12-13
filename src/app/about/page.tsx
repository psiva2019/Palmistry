"use client";

import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { useAppLocale } from "@/components/LocaleProvider";

export default function AboutPage() {
  const { locale } = useAppLocale();
  const tamil = locale === "ta";

  return (
    <main className="min-h-dvh bg-[#f3f5ef] pb-[env(safe-area-inset-bottom)]">
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-4 pb-12 pt-6 sm:px-8 sm:pt-10">
        <section className="mb-8">
          <p className="mb-2 inline-flex rounded-full bg-[#e8f1e8] px-3 py-1 text-[11px] font-bold text-[#237b58]">
            {tamil ? "செயலி & உருவாக்குநர்" : "App & Creator"}
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#15583d] sm:text-4xl">
            {tamil ? "கைரேகை — தமிழ் மரபு உள்ளங்கைப் பார்வை" : "Palmistry — Traditional Palm Reading"}
          </h1>
          <p className="mt-3 text-sm leading-7 text-[#5e655a] sm:text-base">
            {tamil
              ? "தமிழர் கைரேகை மரபையும் நவீன கணினிப் பார்வையையும் இணைக்கும் கலாசார பொழுதுபோக்குச் செயலி."
              : "A cultural entertainment app that combines traditional palm-reading heritage with modern browser-based computer vision."}
          </p>
        </section>
        <section className="rounded-3xl border border-[#d6e7db] bg-white p-5 shadow-sm sm:p-7">
          <p className="text-xs font-bold tracking-widest text-[#237b58]">{tamil ? "உருவாக்குநர்" : "Creator"}</p>
          <h2 className="mt-3 text-xl font-extrabold text-[#15583d]">Siva</h2>
          <p className="mt-1 text-sm font-medium text-[#5e655a]">Full-Stack & AI Application Developer</p>
        </section>
        <section className="mt-6 rounded-3xl border border-[#e7e2d6] bg-[#f0eadc] p-5 sm:p-7">
          <h2 className="text-lg font-bold text-[#15583d]">{tamil ? "பொறுப்புத் துறப்பு" : "Disclaimer"}</h2>
          <p className="mt-2 text-sm leading-7 text-[#5e655a]">
            {tamil
              ? "இது கலாசார மற்றும் பொழுதுபோக்குப் பார்வைக்காக மட்டுமே. மருத்துவம் அல்லது முக்கிய வாழ்க்கை முடிவுகளுக்கு பயன்படுத்த வேண்டாம்."
              : "This app is for cultural and entertainment purposes only. It is not medical advice or a basis for important life decisions."}
          </p>
        </section>
        <div className="mt-8">
          <Link href="/" className="rounded-xl bg-[#237b58] px-5 py-2.5 text-sm font-bold text-white">
            {tamil ? "முகப்புக்குத் திரும்புக" : "Back to Home"}
          </Link>
        </div>
      </div>
    </main>
  );
}
