"use client";

import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { useAppLocale } from "@/components/LocaleProvider";

export default function HelpPage() {
  const { locale } = useAppLocale();
  const tamil = locale === "ta";
  const steps = tamil
    ? [
        ["Step 1", "Google கணக்கில் உள்நுழையுங்கள்", "மேல் வலது மூலையில் அல்லது படி 2-இல் உள்ள Google Sign-In பொத்தானை அழுத்துங்கள்."],
        ["Step 2", "தெளிவான உள்ளங்கைப் படத்தைத் தேர்வு செய்யுங்கள்", "நல்ல வெளிச்சத்தில் உள்ளங்கையைத் தட்டையாகவும் கேமராவுக்கு நேராகவும் பிடிக்கவும்."],
        ["Step 3", "கை மற்றும் பாலின விவரங்களைத் தேர்வு செய்யுங்கள்", "படத்தில் உள்ள கை, ஆதிக்கக் கை மற்றும் விருப்பமான பாலினத்தைத் தேர்வு செய்யுங்கள்."],
        ["Step 4", "ஒப்புதல் அளித்து வாசிப்பைப் பெறுங்கள்", "படம் Gemini AI-க்கு அனுப்பப்படுவதை உறுதிப்படுத்தி வாசிப்பைப் பெறுங்கள்."],
      ]
    : [
        ["Step 1", "Sign in with Google", "Use the Sign-In button in the header or reading details to sign in securely."],
        ["Step 2", "Choose a clear palm photo", "Use good, even lighting and keep the whole palm flat and facing the camera."],
        ["Step 3", "Choose hand details", "Select the hand shown, your dominant hand, and an optional gender preference."],
        ["Step 4", "Consent and get the reading", "Confirm that the palm image may be sent to Gemini, then generate the reading."],
      ];

  return (
    <main className="min-h-dvh bg-[#f3f5ef] pb-[env(safe-area-inset-bottom)]">
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-4 pb-12 pt-6 sm:px-8 sm:pt-10">
        <section className="mb-8">
          <p className="mb-2 inline-flex rounded-full bg-[#e8f1e8] px-3 py-1 text-[11px] font-bold text-[#237b58]">
            {tamil ? "பயன்பாட்டு வழிகாட்டி" : "User guide"}
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#15583d] sm:text-4xl">
            {tamil ? "இந்த செயலியைப் பயன்படுத்துவது எப்படி?" : "How to use Palmistry"}
          </h1>
        </section>
        <section className="grid gap-4 sm:grid-cols-2">
          {steps.map(([step, title, body]) => (
            <article key={step} className="rounded-3xl border border-[#e7e2d6] bg-white p-5 shadow-sm sm:p-6">
              <span className="inline-flex rounded-full bg-[#e8f1e8] px-2.5 py-0.5 text-[11px] font-bold text-[#237b58]">{step}</span>
              <h2 className="mt-2.5 text-lg font-bold text-[#15583d]">{title}</h2>
              <p className="mt-2 text-sm leading-7 text-[#5e655a]">{body}</p>
            </article>
          ))}
        </section>
        <section className="mt-6 rounded-3xl border border-[#e7e2d6] bg-[#f0eadc] p-5 sm:p-7">
          <h2 className="text-lg font-bold text-[#15583d]">{tamil ? "குறிப்புகள்" : "Tips"}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-[#5e655a]">
            {(tamil
              ? ["இயற்கை அல்லது சீரான வெளிச்சத்தைப் பயன்படுத்துங்கள்.", "கையை நேராகவும் முழுமையாகவும் காட்டுங்கள்.", "குறிப்பிட்ட கோடுகள் வழிகாட்டி மதிப்பீடுகள் மட்டுமே.", "1–100 மதிப்பெண்கள் அறிவியல் அளவீடு அல்ல."]
              : ["Use natural or even lighting.", "Keep the whole palm straight and fully visible.", "Displayed line paths are anatomical guide estimates.", "The 1–100 score is not a scientific measurement."]
            ).map((tip) => <li key={tip}>{tip}</li>)}
          </ul>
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
