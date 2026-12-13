import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";

const TECH_STACK = [
  { name: "Next.js 15 & React 19", detail: "வேகமான இணையப் பயன்பாடு மற்றும் API வழிகள்" },
  { name: "MediaPipe Tasks Vision", detail: "உலாவியிலேயே கை landmarks கண்டறிதல்" },
  { name: "Google Gemini AI", detail: "தமிழ் மரபுப் பார்வை மற்றும் கட்டமைக்கப்பட்ட JSON வாசிப்பு" },
  { name: "Google Identity Services", detail: "பாதுகாப்பான Google கணக்கு உள்நுழைவு" },
  { name: "SQLite (node:sqlite)", detail: "பயனர் விவரங்கள் மற்றும் வாசிப்புப் பதிவுப் பராமரிப்பு" },
  { name: "AES-256-GCM அமர்வு", detail: "குறியாக்கப்பட்ட HTTP-only உள்நுழைவு குக்கீ பாதுகாப்பு" },
];

export default function AboutPage() {
  return (
    <main className="min-h-dvh bg-[#f3f5ef] pb-[env(safe-area-inset-bottom)]">
      <SiteHeader />

      <div className="mx-auto max-w-4xl px-4 pb-12 pt-6 sm:px-8 sm:pt-10">
        <section className="mb-8">
          <p className="mb-2 inline-flex rounded-full bg-[#e8f1e8] px-3 py-1 text-[11px] font-bold text-[#237b58]">
            செயலி &amp; உருவாக்குநர் விவரங்கள்
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#15583d] sm:text-4xl">
            கைரேகை — தமிழ் மரபு உள்ளங்கைப் பார்வை
          </h1>
          <p className="mt-3 text-sm leading-7 text-[#5e655a] sm:text-base">
            தமிழர் சாமுத்திரிகா லட்சண மரபையும் நவீன உலாவி-வழி கணினிப் பார்வை (Computer Vision) மற்றும் செயற்கை நுண்ணறிவையும் இணைத்து, எளிய தமிழில் ஊக்கமளிக்கும் கைரேகைப் பார்வையை வழங்கும் வகையில் இச்செயலி உருவாக்கப்பட்டுள்ளது.
          </p>
        </section>

        <section className="rounded-3xl border border-[#d6e7db] bg-white p-5 shadow-sm sm:p-7">
          <p className="text-xs font-bold tracking-widest text-[#237b58]">உருவாக்குநர் விவரங்கள்</p>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#e8f1e8] text-2xl font-extrabold text-[#15583d]">
                S
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-[#15583d]">Siva</h2>
                <p className="text-sm font-medium text-[#5e655a]">Full-Stack &amp; AI Application Developer</p>
                <p className="mt-1 text-xs text-[#777d72]">திட்டம்: kai-rekhai-tamil (Palmistry)</p>
              </div>
            </div>
            <span className="inline-flex w-fit rounded-full border border-[#dce4d9] bg-[#f6f7f2] px-3 py-1.5 text-xs font-semibold text-[#315843]">
              தமிழ் AI &amp; Web Engineering
            </span>
          </div>
          <p className="mt-4 text-sm leading-7 text-[#5e655a]">
            பயனர்களின் தனியுரிமையை மதிக்கும் வகையில், உள்ளங்கைப் படங்கள் உலாவியிலேயே செயலாக்கப்பட்டு Gemini AI வாசிப்பிற்காக மட்டுமே பயன்படுத்தப்படுகின்றன. செயலியின் தரவுத்தளத்தில் பயனர்களின் அடிப்படை Google சுயவிவரம் மற்றும் வாசிப்புச் சுருக்க எண்ணிக்கை மட்டுமே பாதுகாப்பாகப் பராமரிக்கப்படுகிறது.
          </p>
        </section>

        <section className="mt-6 rounded-3xl border border-[#e7e2d6] bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-lg font-bold text-[#15583d]">தொழில்நுட்பக் கட்டமைப்பு</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {TECH_STACK.map((item) => (
              <div key={item.name} className="rounded-2xl bg-[#f6f7f2] p-4">
                <p className="text-sm font-bold text-[#15583d]">{item.name}</p>
                <p className="mt-1 text-xs leading-6 text-[#5e655a]">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-[#e7e2d6] bg-[#f0eadc] p-5 sm:p-7">
          <h2 className="text-lg font-bold text-[#15583d]">பொறுப்புத் துறப்பு</h2>
          <p className="mt-2 text-sm leading-7 text-[#5e655a]">
            இந்தச் செயலி வழங்கும் தகவல்கள் தமிழர் கலாசார மற்றும் பொழுதுபோக்குப் பார்வைக்காக மட்டுமே. மருத்துவம், சட்டம், நிதி அல்லது வாழ்க்கையின் முக்கிய முடிவுகளுக்கு இதை அடிப்படையாகக் கொள்ள வேண்டாம்.
          </p>
        </section>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="rounded-xl bg-[#237b58] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#15583d]">
            முகப்புக்குத் திரும்புக
          </Link>
          <Link href="/help" className="text-sm font-semibold text-[#237b58] hover:underline">
            பயன்பாட்டு உதவிப் பக்கம் →
          </Link>
        </div>
      </div>
    </main>
  );
}
