"use client";

import { useEffect, useState } from "react";
import NextImage from "next/image";
import type { PalmGeometry, PalmLineId, PalmReading } from "@/lib/palm";
import { PALM_LINE_NAMES } from "@/lib/palm";
import { PalmOverlay } from "@/components/PalmScanner";
import { useAppLocale } from "@/components/LocaleProvider";

const sections = [
  { keyTa: "mounts_analysis_ta", keyEn: "mounts_analysis_en", titleTa: "மேடுகளின் பாரம்பரியப் பார்வை", titleEn: "Traditional View of the Mounts", icon: "⛰️" },
  { keyTa: "career_and_wealth_ta", keyEn: "career_and_wealth_en", titleTa: "கல்வி, தொழில் & பொருளாதாரம்", titleEn: "Education, Career & Finances", icon: "🌱" },
  { keyTa: "relationships_and_family_ta", keyEn: "relationships_and_family_en", titleTa: "உறவுகள் & குடும்பம்", titleEn: "Relationships & Family", icon: "💛" },
  { keyTa: "health_and_wellness_ta", keyEn: "health_and_wellness_en", titleTa: "நல்வாழ்வு", titleEn: "Health & Wellness", icon: "☀️" },
  { keyTa: "positive_guidance_ta", keyEn: "positive_guidance_en", titleTa: "உங்களுக்கான நல்வழி", titleEn: "Positive Guidance", icon: "🪷" },
] as const;

type Props = {
  reading: PalmReading;
  image: string;
  geometry: PalmGeometry;
};

export default function ReadingReport({ reading, image, geometry }: Props) {
  const { locale } = useAppLocale();
  const [language, setLanguage] = useState<"ta" | "en">(locale);
  const [shareStatus, setShareStatus] = useState("");
  const [activeLineId, setActiveLineId] = useState<PalmLineId | null>(null);
  useEffect(() => setLanguage(locale), [locale]);
  const english = language === "en";
  const summary = english
    ? `${reading.overall_summary_en}\n\n${reading.positive_guidance_en}\n\n${reading.disclaimer_en}`
    : `${reading.overall_summary_ta}\n\n${reading.positive_guidance_ta}\n\n${reading.disclaimer_ta}`;

  const readAloud = () => {
    if (!("speechSynthesis" in window)) {
      setShareStatus(english ? "Speech reading is unavailable in this browser." : "இந்த உலாவியில் குரல் வாசிப்பு கிடைக்கவில்லை.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(summary);
    utterance.lang = english ? "en-US" : "ta-IN";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
    setShareStatus(english ? "Reading aloud in English." : "தமிழில் வாசிக்கப்படுகிறது.");
  };

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: english ? "My Palm Reading" : "எனது கைரேகைப் பார்வை", text: summary });
      else {
        await navigator.clipboard.writeText(summary);
        setShareStatus(english ? "Summary copied." : "சுருக்கம் நகலெடுக்கப்பட்டது.");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareStatus(english ? "Could not share. Please try again." : "பகிர முடியவில்லை. மீண்டும் முயலுங்கள்.");
    }
  };

  return (
    <article id="reading-report" className="space-y-5">
      <section className="overflow-hidden rounded-3xl border border-[#e7e2d6] bg-white shadow-sm">
        <div className="flex flex-col gap-6 p-5 sm:flex-row sm:p-7">
          <div className="relative mx-auto aspect-square w-full max-w-64 shrink-0 overflow-hidden rounded-2xl bg-[#eee8dc] sm:mx-0">
            <NextImage src={image} alt={english ? "Palm with line markings" : "ரேகைகள் குறிக்கப்பட்ட உள்ளங்கை"} width={384} height={384} unoptimized className="h-full w-full object-cover" />
            <PalmOverlay lines={geometry.lines} activeLineId={activeLineId} />
          </div>
          <div className="flex-1">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="mb-2 text-xs font-bold tracking-widest text-[#237b58]">{english ? "Your Reading" : "உங்கள் வாசிப்பு"}</p>
                <h2 className="text-xl font-bold">{english ? "A view of your journey" : "உங்கள் பயணத்திற்கான ஒரு பார்வை"}</h2>
              </div>
              <div className="flex shrink-0 rounded-lg border border-[#d9ded6] bg-[#f6f7f2] p-1" aria-label="Reading language">
                <button type="button" onClick={() => setLanguage("ta")} aria-pressed={language === "ta"} className={`rounded-md px-2.5 py-1 text-xs font-bold ${language === "ta" ? "bg-[#237b58] text-white" : "text-[#5e655a]"}`}>தமிழ்</button>
                <button type="button" onClick={() => setLanguage("en")} aria-pressed={language === "en"} className={`rounded-md px-2.5 py-1 text-xs font-bold ${language === "en" ? "bg-[#237b58] text-white" : "text-[#5e655a]"}`}>English</button>
              </div>
            </div>
            <p className="report-copy mt-4 text-[15px] text-[#50564d]">{english ? reading.overall_summary_en : reading.overall_summary_ta}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={readAloud} className="rounded-xl border border-[#d9ded6] px-4 py-2.5 text-sm font-semibold text-[#315843] hover:bg-[#f5f8f3]">{english ? "🔊 Listen in English" : "🔊 தமிழில் கேளுங்கள்"}</button>
              <button type="button" onClick={() => void share()} className="rounded-xl bg-[#237b58] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#15583d]">{english ? "Share Reading" : "பார்வையைப் பகிரவும்"}</button>
            </div>
            <p role="status" aria-live="polite" className="mt-2 min-h-5 text-xs text-[#6d7268]">{shareStatus}</p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-[#e7e2d6] bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5">
          <p className="mb-1 text-xs font-bold tracking-widest text-[#237b58]">{english ? "Traditional Meaning of the Lines" : "ரேகைகளின் பாரம்பரியப் பொருள்"}</p>
          <h2 className="text-xl font-bold">{english ? "Four Major Lines" : "நான்கு முக்கிய ரேகைகள்"}</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {reading.lines.map((line, index) => {
            const id = (["life", "head", "heart", "fate"] as const).find((key) => PALM_LINE_NAMES[key].en === line.line_name_en) ?? (["life", "head", "heart", "fate"] as const)[index];
            const color = PALM_LINE_NAMES[id].color;
            const selected = activeLineId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveLineId(selected ? null : id)}
                className={`rounded-2xl border p-4 text-left transition ${selected ? "bg-[#faf8f3] shadow-sm" : "border-[#eeece5] hover:bg-[#faf8f3]"}`}
                style={selected ? { borderColor: color } : undefined}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="flex items-center gap-2 font-bold">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                    <span>{english ? line.line_name_en : line.line_name_ta}</span>
                    {english ? null : <span className="text-xs font-medium text-[#7b8177]">{line.line_name_en}</span>}
                  </h3>
                  <span className="rounded-full px-2.5 py-1 text-xs font-bold" style={{ backgroundColor: `${color}20`, color }}>{line.strength_score}/100</span>
                </div>
                <p className="report-copy mt-3 text-sm text-[#62685f]"><strong className="text-[#343a32]">{english ? "In the image:" : "படத்தில்:"}</strong> {english ? line.visual_observation_en : line.visual_observation_ta}</p>
                <p className="report-copy mt-2 text-sm text-[#62685f]"><strong className="text-[#343a32]">{english ? "Traditional view:" : "பாரம்பரியப் பார்வை:"}</strong> {english ? line.life_prediction_en : line.life_prediction_ta}</p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {sections.map((section) => (
          <div key={section.keyTa} className="rounded-3xl border border-[#e7e2d6] bg-white p-5 shadow-sm sm:p-6">
            <h2 className="font-bold"><span className="mr-2" aria-hidden="true">{section.icon}</span>{english ? section.titleEn : section.titleTa}</h2>
            <p className="report-copy mt-3 text-sm text-[#5b6258]">{english ? reading[section.keyEn] : reading[section.keyTa]}</p>
          </div>
        ))}
      </section>

      <p className="rounded-2xl bg-[#f0eadc] p-4 text-xs leading-6 text-[#665d4c]">{english ? reading.disclaimer_en : reading.disclaimer_ta}</p>
    </article>
  );
}
