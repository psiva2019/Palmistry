import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";

const USAGE_STEPS = [
  {
    step: "படி 1",
    title: "Google கணக்கில் உள்நுழையுங்கள்",
    body: "மேல் வலது மூலையில் அல்லது படி 2-இல் உள்ள Google Sign-In பொத்தானை அழுத்தி உங்கள் Google கணக்கில் உள்நுழையவும். உள்நுழைவு அமர்வு AES-256-GCM குறியாக்கத்துடன் பாதுகாக்கப்படும்; உங்கள் வாசிப்பு எண்ணிக்கையும் சுருக்கப் பதிவும் மட்டும் தரவுத்தளத்தில் (SQLite) சேமிக்கப்படும்.",
  },
  {
    step: "படி 2",
    title: "தெளிவான உள்ளங்கைப் படத்தைத் தேர்வு செய்யுங்கள்",
    body: "நேரடி கேமரா மூலம் படம் எடுக்கலாம் அல்லது சாதனத்திலிருந்து படத்தைப் பதிவேற்றலாம். இயற்கையான அல்லது சீரான வெளிச்சத்தில், உள்ளங்கையைத் தட்டையாகவும் கேமராவுக்கு நேராகவும் வைத்துப் படம் எடுக்கவும். விரல்கள் சற்று பிரிந்திருக்க வேண்டும்; மங்கலாகவோ நிழலாகவோ இருக்கக் கூடாது.",
  },
  {
    step: "படி 3",
    title: "ஆண் / பெண் கைத் தேர்வு & விவரங்கள்",
    body: "படத்தில் உள்ள கை (வலது / இடது), உங்கள் ஆதிக்கக் கை மற்றும் பாலினத்தைத் தேர்வு செய்யுங்கள். பாரம்பரிய சாமுத்திரிகா லட்சணப்படி ஆண்களுக்கு வலது கையும், பெண்களுக்கு இடது கையும் முதன்மை வாசிப்புக்குப் பரிந்துரைக்கப்படுகிறது.",
  },
  {
    step: "படி 4",
    title: "ஒப்புதல் அளித்து வாசிப்பைப் பெறுங்கள்",
    body: "உங்கள் படம் உலாவியிலேயே MediaPipe மூலம் பகுப்பாய்வு செய்யப்பட்டு, 384×384 அளவிலான செதுக்கப்பட்ட உள்ளங்கைப் பகுதி மட்டும் Gemini AI-க்கு அனுப்பப்படும். ஒப்புதல் பெட்டியைத் தேர்ந்தெடுத்து \"எனது கைரேகை வாசிப்பைப் பெறுக\" பொத்தானை அழுத்தவும்.",
  },
];

const TIPS = [
  "பின்னணி சாதாரணமாகவும் கைக்கு மாறுபட்ட நிறத்திலும் இருந்தால் ரேகைகள் துல்லியமாகத் தெரியும்.",
  "நேரடி Flash ஒளி உள்ளங்கையில் பிரதிபலிப்பை ஏற்படுத்தலாம்; மென்மையான பகல் வெளிச்சம் சிறந்தது.",
  "படம் எடுத்த பிறகு காட்டப்படும் 4 ரேகைக் கோடுகள் வழிகாட்டி மதிப்பீடுகள் மட்டுமே.",
  "1–100 வலிமை மதிப்பெண் என்பது படத்தின் காட்சித் தெளிவு மற்றும் மரபு விளக்க வலிமையைக் குறிக்கும்; அறிவியல் அளவீடு அல்ல.",
];

export default function HelpPage() {
  return (
    <main className="min-h-dvh bg-[#f3f5ef] pb-[env(safe-area-inset-bottom)]">
      <SiteHeader />

      <div className="mx-auto max-w-4xl px-4 pb-12 pt-6 sm:px-8 sm:pt-10">
        <section className="mb-8">
          <p className="mb-2 inline-flex rounded-full bg-[#e8f1e8] px-3 py-1 text-[11px] font-bold text-[#237b58]">
            பயன்பாட்டு வழிகாட்டி
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#15583d] sm:text-4xl">
            கைரேகை செயலியைப் பயன்படுத்துவது எப்படி?
          </h1>
          <p className="mt-3 text-sm leading-7 text-[#5e655a] sm:text-base">
            துல்லியமான உள்ளங்கைப் படத்தை எடுத்து, தமிழ் மரபுப் பார்வையைப் பெறுவதற்கான முழுமையான வழிமுறைகள் கீழே கொடுக்கப்பட்டுள்ளன.
          </p>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          {USAGE_STEPS.map((item) => (
            <article key={item.step} className="rounded-3xl border border-[#e7e2d6] bg-white p-5 shadow-sm sm:p-6">
              <span className="inline-flex rounded-full bg-[#e8f1e8] px-2.5 py-0.5 text-[11px] font-bold text-[#237b58]">
                {item.step}
              </span>
              <h2 className="mt-2.5 text-lg font-bold text-[#15583d]">{item.title}</h2>
              <p className="mt-2 text-sm leading-7 text-[#5e655a]">{item.body}</p>
            </article>
          ))}
        </section>

        <section className="mt-6 rounded-3xl border border-[#d6e7db] bg-[#eef7f1] p-5 sm:p-7">
          <h2 className="text-lg font-bold text-[#15583d]">ஆண் மற்றும் பெண் கைத் தேர்வுப் பரிந்துரை</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-white p-4">
              <p className="text-sm font-bold text-[#15583d]">ஆண்கள் — வலது கை (Right Hand)</p>
              <p className="mt-1.5 text-xs leading-6 text-[#5e655a]">
                பாரம்பரிய சாமுத்திரிகா லட்சணத்தின்படி ஆண்களுக்கு வலது கை தற்போதைய வாழ்க்கைப் பயணம், முயற்சி மற்றும் முதன்மைப் பலன்களைப் பார்க்கப் பரிந்துரைக்கப்படுகிறது. இடது கை பிறவி இயல்பைக் காட்டும்.
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4">
              <p className="text-sm font-bold text-[#15583d]">பெண்கள் — இடது கை (Left Hand)</p>
              <p className="mt-1.5 text-xs leading-6 text-[#5e655a]">
                பாரம்பரிய முறைப்படி பெண்களுக்கு இடது கை முதன்மை வாசிப்புக்குப் பரிந்துரைக்கப்படுகிறது. வலது கை செயல்பாட்டுத் திறன் மற்றும் முயற்சியைக் காட்டும்; நவீனப் பார்வையில் ஆதிக்கக் கையையும் பார்க்கலாம்.
              </p>
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-[#e7e2d6] bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-bold text-[#15583d]">சிறந்த முடிவுகளுக்கான குறிப்புகள்</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-[#5e655a]">
            {TIPS.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </section>

        <section className="mt-6 rounded-3xl border border-[#e7e2d6] bg-[#f0eadc] p-5 sm:p-7">
          <h2 className="text-lg font-bold text-[#15583d]">சிக்கல் தீர்க்கும் வழிகள் (Troubleshooting)</h2>
          <dl className="mt-3 space-y-3 text-sm">
            <div>
              <dt className="font-bold text-[#41483f]">கை அடையாளம் காணப்படவில்லை என்றால்:</dt>
              <dd className="mt-0.5 text-[#5e655a]">வெளிச்சத்தை அதிகரித்து, உள்ளங்கையைக் கேமராவுக்கு நேராகவும் முழுமையாகத் தெரியுமாறும் பிடித்து மீண்டும் படம் எடுக்கவும்.</dd>
            </div>
            <div>
              <dt className="font-bold text-[#41483f]">Google உள்நுழைவு தோன்றவில்லை என்றால்:</dt>
              <dd className="mt-0.5 text-[#5e655a]">உலாவியில் third-party cookies / popups தடுக்கப்படவில்லை என்பதை உறுதிப்படுத்தி பக்கத்தை reload செய்யவும்.</dd>
            </div>
            <div>
              <dt className="font-bold text-[#41483f]">வாசிப்பு உருவாகவில்லை என்றால்:</dt>
              <dd className="mt-0.5 text-[#5e655a]">இணைய இணைப்பைச் சரிபார்த்து, சில வினாடிகள் கழித்து மீண்டும் முயற்சிக்கவும்.</dd>
            </div>
          </dl>
        </section>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="rounded-xl bg-[#237b58] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#15583d]">
            முகப்புக்குத் திரும்புக
          </Link>
          <Link href="/about" className="text-sm font-semibold text-[#237b58] hover:underline">
            செயலி &amp; உருவாக்குநர் விவரங்கள் →
          </Link>
        </div>
      </div>
    </main>
  );
}
