"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import PalmScanner from "@/components/PalmScanner";
import ReadingReport from "@/components/ReadingReport";
import SiteHeader from "@/components/SiteHeader";
import type { HandSide, PalmGeometry, PalmReading } from "@/lib/palm";
import { useAppLocale } from "@/components/LocaleProvider";

type Gender = "விருப்பத் தேர்வு" | "ஆண்" | "பெண்";

function getErrorDetails(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      cause: error.cause instanceof Error
        ? { name: error.cause.name, message: error.cause.message }
        : typeof error.cause === "string" ? error.cause : undefined,
    };
  }
  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;
    const keys = Object.getOwnPropertyNames(error);
    return {
      name: typeof record.name === "string" ? record.name : "UnknownError",
      message: typeof record.message === "string" ? record.message : String(error),
      stack: typeof record.stack === "string" ? record.stack : undefined,
      ownProperties: keys,
    };
  }
  return { name: "UnknownError", message: String(error) };
}

export default function Home() {
  const { locale } = useAppLocale();
  const isEnglish = locale === "en";
  const { user, recentReadings, refreshSession } = useAuth();
  const [image, setImage] = useState("");
  const [handSide, setHandSide] = useState<HandSide>("வலது கை");
  const [geometry, setGeometry] = useState<PalmGeometry | null>(null);
  const [gender, setGender] = useState<Gender>("விருப்பத் தேர்வு");
  const [dominantHand, setDominantHand] = useState<HandSide>("வலது கை");
  const [consent, setConsent] = useState(false);
  const [reading, setReading] = useState<PalmReading | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onPalmReady = useCallback((data: string, detectedHand: HandSide, palmGeometry: PalmGeometry) => {
    setImage(data);
    setHandSide(detectedHand);
    setGeometry(palmGeometry);
    setReading(null);
    setError("");
  }, []);

  const onPalmCleared = useCallback(() => {
    setImage("");
    setGeometry(null);
    setReading(null);
    setConsent(false);
    setError("");
  }, []);

  const recommendedHand: HandSide | null = gender === "ஆண்" ? "வலது கை" : gender === "பெண்" ? "இடது கை" : null;

  const analyze = async () => {
    if (!user) {
      setError("வாசிப்பைப் பெற முதலில் Google கணக்கில் உள்நுழையவும்.");
      return;
    }
    if (!image || !geometry) {
      setError("முதலில் உள்ளங்கைப் படத்தைத் தேர்வு செய்யுங்கள்.");
      return;
    }
    if (!consent) {
      setError("படம் Gemini AI சேவைக்கு அனுப்பப்படுவதை உறுதிப்படுத்தவும்.");
      return;
    }
    setBusy(true);
    setError("");
    const requestId = typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `palm-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const startedAt = performance.now();
    console.info("[Palmistry] Reading request started", {
      requestId,
      endpoint: "/api/analyze-palm",
      imageBytes: new Blob([image]).size,
      lineCount: geometry.lines.length,
      handSide,
    });
    try {
      const response = await fetch("/api/analyze-palm", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Request-ID": requestId },
        body: JSON.stringify({ image, handSide, dominantHand, gender, geometry }),
      });
      const responseText = await response.text();
      let result: (PalmReading | { error?: string }) & { requestId?: string };
      try {
        result = JSON.parse(responseText) as PalmReading | { error?: string; requestId?: string };
      } catch (parseError) {
        console.error("[Palmistry] Reading response was not valid JSON", {
          requestId,
          status: response.status,
          contentType: response.headers.get("content-type"),
          durationMs: Math.round(performance.now() - startedAt),
          responsePreview: responseText.slice(0, 500),
          parseError,
        });
        throw new Error(`சேவையகத்தின் பதிலைப் படிக்க முடியவில்லை (HTTP ${response.status}).`);
      }
      console.info("[Palmistry] Reading response received", {
        requestId: result.requestId ?? response.headers.get("x-request-id") ?? requestId,
        status: response.status,
        ok: response.ok,
        durationMs: Math.round(performance.now() - startedAt),
      });
      if (!response.ok) {
        console.error("[Palmistry] Reading API error response", {
          requestId,
          status: response.status,
          result,
        });
        throw new Error("error" in result && result.error ? result.error : `வாசிப்பைப் பெற முடியவில்லை (HTTP ${response.status}).`);
      }
      setReading(result as PalmReading);
      void refreshSession();
      window.setTimeout(() => document.getElementById("reading-report")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } catch (caught) {
      const errorDetails = getErrorDetails(caught);
      console.error(`[Palmistry] Reading request failed ${JSON.stringify({
        requestId,
        endpoint: "/api/analyze-palm",
        ...errorDetails,
        durationMs: Math.round(performance.now() - startedAt),
        online: navigator.onLine,
      })}`);
      setError(`${errorDetails.message || "வாசிப்பைப் பெற முடியவில்லை. மீண்டும் முயலுங்கள்."} · கோரிக்கை ID: ${requestId}`);
    } finally {
      setBusy(false);
    }
  };

  const activeStep = reading ? 2 : image ? 1 : 0;

  return (
    <main className="min-h-dvh bg-[#f3f5ef] pb-[env(safe-area-inset-bottom)]">
      <SiteHeader />

      <div className="mx-auto max-w-6xl px-4 pb-10 pt-5 sm:px-8 sm:pt-10">
        <section className="mb-6 sm:mb-9 sm:text-center">
          <p className="mb-2 inline-flex rounded-full bg-[#e8f1e8] px-3 py-1 text-[11px] font-bold text-[#237b58]">{isEnglish ? "A traditional view of your palm" : "உங்கள் உள்ளங்கையில் ஒரு பாரம்பரியப் பார்வை"}</p>
          <h1 className="max-w-3xl text-2xl font-extrabold leading-tight tracking-tight sm:mx-auto sm:text-5xl">{isEnglish ? <>Discover your palm lines,<br className="hidden sm:block" /> explore your journey</> : <>உங்கள் கைரேகைகளை அறிந்து,<br className="hidden sm:block" /> உங்கள் பயணத்தைப் பாருங்கள்</>}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#6d7268] sm:mx-auto sm:mt-4 sm:text-base sm:leading-7">{isEnglish ? "Analyze the image in your browser and receive an encouraging traditional palm-reading view of four major lines." : "படத்தை உலாவியிலேயே பகுப்பாய்வு செய்து, நான்கு முக்கிய ரேகைகளுக்கான ஊக்கமளிக்கும் தமிழ்ப் பாரம்பரிய வாசிப்பைப் பெறுங்கள்."}</p>
        </section>

        <nav aria-label="செயல்முறை" className="mb-4 grid grid-cols-3 gap-2 sm:mx-auto sm:mb-6 sm:max-w-xl">
          {(isEnglish ? [["1", "Photo"], ["2", "Details"], ["3", "Reading"]] : [["1", "படம்"], ["2", "விவரங்கள்"], ["3", "வாசிப்பு"]]).map(([number, label], index) => (
            <div key={number} aria-current={index === activeStep ? "step" : undefined} className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2 text-xs font-semibold ${index === activeStep ? "bg-[#237b58] text-white" : index < activeStep ? "bg-[#e2f0e5] text-[#15583d]" : "bg-white text-[#777d72]"}`}>
              <span className="grid h-5 w-5 place-items-center rounded-full bg-white/25 text-[10px]">{number}</span>{label}
            </div>
          ))}
        </nav>

        <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
          <div className="space-y-6">
            <PalmScanner onPalmReady={onPalmReady} onPalmCleared={onPalmCleared} busy={busy} />
            <section className="rounded-3xl border border-[#e7e2d6] bg-white p-4 shadow-sm sm:p-7">
              <p className="mb-1 text-xs font-bold tracking-widest text-[#237b58]">{isEnglish ? "Step 2 · Your choices" : "படி 2 · உங்கள் தேர்வு"}</p>
              <h2 className="mb-4 text-lg font-bold sm:mb-5 sm:text-xl">{isEnglish ? "Reading details" : "வாசிப்பிற்கான விவரங்கள்"}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold text-[#41483f]">{isEnglish ? "Hand shown in the photo" : "படத்தில் உள்ள கை"}
                  <select value={handSide} onChange={(event) => setHandSide(event.target.value as HandSide)} className="mt-2 block min-h-12 w-full rounded-xl border border-[#d9ded6] bg-white px-3 py-3 text-base sm:text-sm">
                    <option value="வலது கை">{isEnglish ? "Right hand" : "வலது கை"}</option><option value="இடது கை">{isEnglish ? "Left hand" : "இடது கை"}</option>
                  </select>
                </label>
                <label className="text-sm font-semibold text-[#41483f]">{isEnglish ? "Your dominant hand" : "உங்கள் ஆதிக்கக் கை"}
                  <select value={dominantHand} onChange={(event) => setDominantHand(event.target.value as HandSide)} className="mt-2 block min-h-12 w-full rounded-xl border border-[#d9ded6] bg-white px-3 py-3 text-base sm:text-sm">
                    <option value="வலது கை">{isEnglish ? "Right hand" : "வலது கை"}</option><option value="இடது கை">{isEnglish ? "Left hand" : "இடது கை"}</option>
                  </select>
                </label>
                <label className="text-sm font-semibold text-[#41483f] sm:col-span-2">{isEnglish ? "Gender" : "பாலினம்"} <span className="font-normal text-[#7b8177]">{isEnglish ? "(Optional)" : "(விருப்பம்)"}</span>
                  <select value={gender} onChange={(event) => setGender(event.target.value as Gender)} className="mt-2 block min-h-12 w-full rounded-xl border border-[#d9ded6] bg-white px-3 py-3 text-base sm:max-w-[calc(50%-0.5rem)] sm:text-sm">
                    <option value="விருப்பத் தேர்வு">{isEnglish ? "Prefer not to say" : "விருப்பத் தேர்வு"}</option><option value="ஆண்">{isEnglish ? "Male" : "ஆண்"}</option><option value="பெண்">{isEnglish ? "Female" : "பெண்"}</option>
                  </select>
                </label>
              </div>
              <div className="mt-4 rounded-2xl border border-[#d6e7db] bg-[#eef7f1] p-3.5 text-xs leading-6 text-[#1f513b]">
                <p className="font-bold">{isEnglish ? "Traditional hand recommendation:" : "மரபுப் பரிந்துரை (ஆண் / பெண் கைத் தேர்வு):"}</p>
                {recommendedHand ? (
                  <p className="mt-1">
                    {gender === "ஆண்"
                      ? (isEnglish ? "Traditionally, the right hand is recommended as the primary hand for men." : "ஆண்களுக்கு பாரம்பரியமாக வலது கை (Right Hand) முதன்மை வாசிப்புக்குப் பரிந்துரைக்கப்படுகிறது.")
                      : (isEnglish ? "Traditionally, the left hand is recommended as the primary hand for women." : "பெண்களுக்கு பாரம்பரியமாக இடது கை (Left Hand) முதன்மை வாசிப்புக்குப் பரிந்துரைக்கப்படுகிறது.")}
                    {handSide !== recommendedHand && (
                      <button
                        type="button"
                        onClick={() => setHandSide(recommendedHand)}
                        className="ml-2 inline-flex rounded-lg bg-[#237b58] px-2.5 py-0.5 text-[11px] font-bold text-white hover:bg-[#15583d]"
                      >
                        {isEnglish ? `Switch to ${recommendedHand === "வலது கை" ? "Right hand" : "Left hand"}` : `${recommendedHand} என மாற்றுக`}
                      </button>
                    )}
                  </p>
                ) : (
                  <p className="mt-1">
                    {isEnglish
                      ? "Traditional palm-reading guidance associates the right hand with men and the left hand with women. You may also choose your dominant hand from a modern perspective."
                      : <>பாரம்பரிய சாமுத்திரிகா மரபின்படி <strong>ஆண்களுக்கு வலது கை</strong> மற்றும் <strong>பெண்களுக்கு இடது கை</strong> முதன்மை வாசிப்புக்குப் பரிந்துரைக்கப்படுகிறது. நவீனப் பார்வையில் உங்கள் ஆதிக்கக் கையையும் தேர்வு செய்யலாம்.</>}
                  </p>
                )}
              </div>
              {!user && (
                <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#e7e2d6] bg-[#faf8f3] p-4 sm:flex-row sm:items-center">
                  <div className="text-xs leading-5 text-[#41483f]">
                    <p className="font-bold text-[#15583d]">{isEnglish ? "Sign in with Google" : "Google கணக்கில் உள்நுழையவும்"}</p>
                    <p className="text-[#6d7268]">{isEnglish ? "Your reading count and short history will be kept securely." : "உங்கள் வாசிப்பு எண்ணிக்கையும் சுருக்கப் பதிவும் பாதுகாப்பாகப் பராமரிக்கப்படும்."}</p>
                  </div>
                  <GoogleSignInButton size="medium" />
                </div>
              )}
              <label className="mt-5 flex items-start gap-3 rounded-xl bg-[#f6f7f2] p-3 text-xs leading-6 text-[#5e655a]">
                <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 h-4 w-4 accent-[#237b58]" />
                <span>{isEnglish ? "I understand that my palm image will be sent to Google Gemini AI to generate a reading. This app does not save the image." : "எனது உள்ளங்கைப் படம் வாசிப்பை உருவாக்க Google Gemini AI-க்கு அனுப்பப்படும் என்பதைப் புரிந்துகொள்கிறேன். இந்தச் செயலி படத்தைச் சேமிக்காது."}</span>
              </label>
              {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
              <div className="sticky bottom-0 z-10 -mx-4 mt-4 border-t border-[#e8e4da] bg-white/95 px-4 py-3 pb-[calc(.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:static sm:mx-0 sm:mt-5 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
                <button type="button" onClick={() => void analyze()} disabled={busy || !image} className="min-h-12 w-full rounded-xl bg-[#237b58] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#15583d] disabled:cursor-not-allowed disabled:opacity-50">
                  {busy ? (isEnglish ? "Generating your reading…" : "உங்கள் வாசிப்பு உருவாகிறது…") : (isEnglish ? "Get my palm reading" : "எனது கைரேகை வாசிப்பைப் பெறுக")}
                </button>
              </div>
              <p className="mt-3 text-center text-xs text-[#7b8177]">வாசிப்பு பொழுதுபோக்கு மற்றும் கலாசாரப் பார்வைக்காக மட்டுமே.</p>
            </section>
          </div>

          <aside className="space-y-5">
            <section className="rounded-3xl border border-[#e7e2d6] bg-[#f0eadc] p-5 sm:p-6">
              <p className="mb-3 text-xs font-bold tracking-widest text-[#776c56]">{isEnglish ? "Four Major Lines" : "நான்கு முக்கிய ரேகைகள்"}</p>
              <ul className="space-y-3">
                {[
                  ["Life line", "Life line", "#30b77a"],
                  ["Head line", "Head line", "#5298ff"],
                  ["Heart line", "Heart line", "#f16e83"],
                  ["Fate line", "Fate line", "#f4b740"],
                ].map(([name, en, color]) => <li key={en} className="flex items-center gap-3 text-sm"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} /><span className="font-semibold">{isEnglish ? name : ({ "Life line": "ஆயுள் ரேகை", "Head line": "புத்தி ரேகை", "Heart line": "இருதய ரேகை", "Fate line": "விதி ரேகை" } as Record<string, string>)[name]}</span><span className="text-xs text-[#777263]">{isEnglish ? "" : en}</span></li>)}
              </ul>
            </section>
            <section className="rounded-3xl border border-[#e7e2d6] bg-white p-5 sm:p-6">
              <h2 className="mb-3 font-bold">{isEnglish ? "Your privacy" : "உங்கள் தனியுரிமை"}</h2>
              <p className="text-sm leading-7 text-[#646b60]">{isEnglish ? "Hand detection and image processing happen in your browser. Only after consent is the cropped palm image sent to Gemini for reading; the app does not save the image." : "கை கண்டறிதலும் படத் திருத்தமும் உங்கள் உலாவியிலேயே நடைபெறும். நீங்கள் ஒப்புதல் அளித்த பிறகு, வாசிப்புக்காகச் செதுக்கிய படம் மட்டும் Gemini API-க்கு அனுப்பப்படுகிறது; இந்தச் செயலி படத்தைச் சேமிக்காது."}</p>
            </section>
            <section className="rounded-3xl border border-[#e7e2d6] bg-white p-5 sm:p-6">
              <h2 className="mb-2 font-bold">{isEnglish ? "A small reminder" : "ஒரு சிறிய நினைவூட்டல்"}</h2>
              <p className="text-sm leading-7 text-[#646b60]">{isEnglish ? "Palm reading is a cultural tradition, not a scientifically confirmed prediction. Do not use it for important life or health decisions." : "கைரேகை வாசிப்பு ஒரு கலாசார மரபு; அறிவியல் உறுதிப்படுத்தப்பட்ட எதிர்காலக் கணிப்பு அல்ல. முக்கியமான வாழ்க்கை அல்லது உடல்நல முடிவுகளுக்கு இதை அடிப்படையாகக் கொள்ள வேண்டாம்."}</p>
            </section>
            {user && (
              <section className="rounded-3xl border border-[#e7e2d6] bg-white p-5 sm:p-6">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-bold text-[#15583d]">உங்கள் வாசிப்புப் பதிவு</h2>
                  <span className="rounded-full bg-[#e8f1e8] px-2.5 py-0.5 text-xs font-bold text-[#237b58]">
                    மொத்தம்: {user.readingCount}
                  </span>
                </div>
                {recentReadings.length === 0 ? (
                  <p className="text-xs leading-6 text-[#646b60]">இன்னும் வாசிப்புகள் பதிவு செய்யப்படவில்லை. உங்கள் முதல் வாசிப்பை உருவாக்குங்கள்.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {recentReadings.slice(0, 3).map((item) => (
                      <li key={item.id} className="rounded-2xl bg-[#f6f7f2] p-3 text-xs">
                        <div className="mb-1 flex items-center justify-between font-semibold text-[#15583d]">
                          <span>{item.hand_side} · {item.gender}</span>
                          <span className="text-[11px] font-normal text-[#777d72]">
                            {new Date(item.created_at).toLocaleDateString("ta-IN")}
                          </span>
                        </div>
                        <p className="line-clamp-2 leading-5 text-[#5e655a]">{item.overall_summary_ta}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </aside>
        </div>

        {reading && image && geometry && <div className="mt-10"><ReadingReport reading={reading} image={image} geometry={geometry} /></div>}
        <footer className="mt-8 border-t border-[#e8e4da] pt-5 text-center text-xs leading-6 text-[#85887f] sm:mt-12">
          {isEnglish ? "Palmistry · A respectful cultural view inspired by traditional palm-reading heritage." : "கைரேகை · தமிழர் பாரம்பரியத்தை மரியாதையுடன் பகிரும் ஒரு கலாசாரப் பார்வை."}
          <br />
          {isEnglish ? "Images are processed in your browser and sent only after your consent." : "படங்கள் உங்கள் உலாவியில் செயலாக்கப்பட்டு, வாசிப்பிற்காக மட்டும் அனுப்பப்படும்."}
          <div className="mt-2 flex items-center justify-center gap-4 font-semibold text-[#237b58]">
            <Link href="/help" className="hover:underline">{isEnglish ? "Help" : "பயன்பாட்டு உதவி"}</Link>
            <span aria-hidden="true">·</span>
            <Link href="/about" className="hover:underline">{isEnglish ? "About & Creator" : "எங்களைப் பற்றி &amp; உருவாக்குநர்"}</Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
