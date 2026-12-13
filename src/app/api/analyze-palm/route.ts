import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { recordUserReading } from "@/lib/db";
import { PALM_LINE_NAMES } from "@/lib/palm";

export const runtime = "nodejs";
export const maxDuration = 60;

const lineIds = ["life", "head", "heart", "fate"] as const;
const pointSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});
const lineSchema = z.object({
  id: z.enum(lineIds),
  nameTa: z.string().max(40),
  nameEn: z.string().max(40),
  color: z.string().max(20),
  points: z.array(pointSchema).min(2).max(100),
});
const requestSchema = z.object({
  image: z.string().min(100).max(4_000_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/),
  handSide: z.enum(["இடது கை", "வலது கை"]),
  dominantHand: z.enum(["இடது கை", "வலது கை"]),
  gender: z.enum(["விருப்பத் தேர்வு", "ஆண்", "பெண்"]),
  geometry: z.object({
    cropWidth: z.literal(384),
    cropHeight: z.literal(384),
    lines: z.array(lineSchema).length(4),
    quality: z.object({
      brightness: z.number().min(0).max(255),
      sharpness: z.number().min(0).max(1020),
      tiltDegrees: z.number().min(-180).max(180),
    }),
  }),
});

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    overall_summary_ta: { type: Type.STRING },
    overall_summary_en: { type: Type.STRING },
    lines: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          line_name_ta: { type: Type.STRING },
          line_name_en: { type: Type.STRING },
          visual_observation_ta: { type: Type.STRING },
          life_prediction_ta: { type: Type.STRING },
          visual_observation_en: { type: Type.STRING },
          life_prediction_en: { type: Type.STRING },
          strength_score: { type: Type.INTEGER },
        },
        required: ["line_name_ta", "line_name_en", "visual_observation_ta", "life_prediction_ta", "visual_observation_en", "life_prediction_en", "strength_score"],
      },
    },
    mounts_analysis_ta: { type: Type.STRING },
    career_and_wealth_ta: { type: Type.STRING },
    relationships_and_family_ta: { type: Type.STRING },
    health_and_wellness_ta: { type: Type.STRING },
    positive_guidance_ta: { type: Type.STRING },
    disclaimer_ta: { type: Type.STRING },
    mounts_analysis_en: { type: Type.STRING },
    career_and_wealth_en: { type: Type.STRING },
    relationships_and_family_en: { type: Type.STRING },
    health_and_wellness_en: { type: Type.STRING },
    positive_guidance_en: { type: Type.STRING },
    disclaimer_en: { type: Type.STRING },
  },
  required: [
    "overall_summary_ta",
    "overall_summary_en",
    "lines",
    "mounts_analysis_ta",
    "career_and_wealth_ta",
    "relationships_and_family_ta",
    "health_and_wellness_ta",
    "positive_guidance_ta",
    "disclaimer_ta",
    "mounts_analysis_en",
    "career_and_wealth_en",
    "relationships_and_family_en",
    "health_and_wellness_en",
    "positive_guidance_en",
    "disclaimer_en",
  ],
};

const DISCLAIMER = "இது தமிழர் கைரேகை மரபை அடிப்படையாகக் கொண்ட கலாசார மற்றும் பொழுதுபோக்கு நோக்கிலான பார்வை மட்டுமே; உறுதியான எதிர்காலக் கணிப்போ மருத்துவ ஆலோசனையோ அல்ல.";

function getRequestId(request: Request) {
  const suppliedId = request.headers.get("x-request-id");
  return suppliedId && /^[a-zA-Z0-9_-]{1,80}$/.test(suppliedId) ? suppliedId : crypto.randomUUID();
}

function logRequest(requestId: string, event: string, details: Record<string, unknown> = {}) {
  console.info(JSON.stringify({
    scope: "palm-reading-api",
    requestId,
    event,
    timestamp: new Date().toISOString(),
    ...details,
  }));
}

function describeError(error: unknown, apiKey?: string) {
  const redact = (value: string) => value
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[REDACTED_API_KEY]")
    .replace(/Bearer\s+\S+/gi, "Bearer [REDACTED]")
    .replaceAll(apiKey ?? "\u0000", "[REDACTED_API_KEY]")
    .slice(0, 3000);
  if (error instanceof Error) {
    return {
      name: error.name,
      message: redact(error.message),
      stack: error.stack ? redact(error.stack) : undefined,
    };
  }
  return { name: "UnknownError", message: redact(String(error)) };
}

function errorResponse(requestId: string, message: string, status: number, details?: unknown) {
  return Response.json(
    details !== undefined ? { error: message, requestId, details } : { error: message, requestId },
    {
      status,
      headers: { "Cache-Control": "no-store", "X-Request-ID": requestId },
    },
  );
}

type PalmLineResult = {
  line_name_ta: string;
  line_name_en: string;
  visual_observation_ta: string;
  life_prediction_ta: string;
  visual_observation_en: string;
  life_prediction_en: string;
  strength_score: number;
};

function isPalmReading(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  const requiredTextFields = [
    "overall_summary_ta", "mounts_analysis_ta", "career_and_wealth_ta",
    "relationships_and_family_ta", "health_and_wellness_ta", "positive_guidance_ta",
    "overall_summary_en", "mounts_analysis_en", "career_and_wealth_en",
    "relationships_and_family_en", "health_and_wellness_en", "positive_guidance_en",
    "disclaimer_en",
  ];
  if (requiredTextFields.some((field) => typeof record[field] !== "string" || !(record[field] as string).trim())) return false;
  if (!Array.isArray(record.lines) || record.lines.length !== 4) return false;
  return record.lines.every((line) => {
    if (!line || typeof line !== "object") return false;
    const item = line as Record<string, unknown>;
    return typeof item.line_name_ta === "string"
      && typeof item.line_name_en === "string"
      && typeof item.visual_observation_ta === "string"
      && typeof item.life_prediction_ta === "string"
      && typeof item.visual_observation_en === "string"
      && typeof item.life_prediction_en === "string"
      && typeof item.strength_score === "number"
      && Number.isInteger(item.strength_score)
      && item.strength_score >= 1
      && item.strength_score <= 100;
  });
}

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  const startedAt = Date.now();
  const session = await getServerSession();
  if (!session) {
    logRequest(requestId, "unauthorized", { status: 401 });
    return errorResponse(requestId, "வாசிப்பைப் பெற முதலில் Google கணக்கில் உள்நுழையவும்.", 401);
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  logRequest(requestId, "request_received", {
    method: request.method,
    contentLength: Number.isFinite(contentLength) ? contentLength : null,
    contentType: request.headers.get("content-type"),
  });
  if (contentLength > 5_000_000) {
    logRequest(requestId, "request_rejected", { reason: "content_length_limit", status: 413 });
    return errorResponse(requestId, "படத்தின் அளவு மிக அதிகம். சிறிய படத்தைத் தேர்வு செய்யுங்கள்.", 413);
  }
  let raw: unknown;
  try {
    raw = await request.json();
  } catch (error) {
    logRequest(requestId, "invalid_json", { error: describeError(error) });
    return errorResponse(requestId, "கோரிக்கையைப் படிக்க முடியவில்லை.", 400);
  }
  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map(({ code, path, message }) => ({
      code,
      path: path.join("."),
      message,
    }));
    logRequest(requestId, "request_validation_failed", { issues });
    return errorResponse(requestId, "பட விவரங்கள் சரியாக இல்லை. மீண்டும் படம் எடுக்கவும்.", 400, issues);
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    logRequest(requestId, "configuration_error", { reason: "GEMINI_API_KEY_missing", status: 503 });
    return errorResponse(requestId, "Gemini API விசை அமைக்கப்படவில்லை. .env.local கோப்பில் GEMINI_API_KEY சேர்க்கவும்.", 503);
  }

  const { image, handSide, dominantHand, gender, geometry } = parsed.data;
  logRequest(requestId, "request_validated", {
    imageCharacters: image.length,
    imageBytes: Math.floor((image.length * 3) / 4),
    handSide,
    dominantHand,
    gender,
    lineCount: geometry.lines.length,
    quality: geometry.quality,
  });
  const names = lineIds.map((id) => `${PALM_LINE_NAMES[id].ta} (${PALM_LINE_NAMES[id].en})`).join(", ");
  const prompt = `நீங்கள் தமிழர் கைரேகை மரபை அறிந்த, பொறுப்பான தமிழ் மற்றும் ஆங்கிலப் பண்பாட்டு விளக்குநர். இயல்பான, மரியாதையான, எளிய தமிழிலும் ஆங்கிலத்திலும் கீழே உள்ள JSON வடிவில் மட்டும் பதிலளிக்கவும்.

படத்தில் உள்ளங்கை ரேகைகளின் மேம்படுத்தப்பட்ட சிறு பகுதி உள்ளது. இணைக்கப்பட்ட கோடு வடிவங்கள் landmarks அடிப்படையிலான வழிகாட்டி மதிப்பீடுகள் மட்டுமே; அவை சரிபார்க்கப்பட்ட ரேகை-பிரிப்பு மாதிரி அல்ல. படத்தில் தெளிவாகத் தெரிவதையே காட்சி கவனிப்பாகக் குறிப்பிடுங்கள்; தெரியாத நுணுக்கங்களை உண்மையாகக் கூறாதீர்கள். சுட்டுக் காட்டிய நான்கு ரேகைகளையும், வலிமை மதிப்பெண்களையும் உள்ளடக்குங்கள். ${names}

சூழல்: காட்டப்பட்ட கை ${handSide}; பயனர் ஆதிக்கக் கை ${dominantHand}; பாலினத் தேர்வு ${gender}. பாலினத்தை வைத்து குணம் அல்லது விதியை ஊகிக்காதீர்கள். ஆதிக்கக் கை/மற்ற கை பற்றிய மரபு விளக்கத்தை உறுதியான உண்மையாக அல்ல, பாரம்பரியப் பார்வையாக மட்டும் சொல்லுங்கள்.

*_ta புலங்களில் தமிழில் பதிலளிக்கவும்; *_en புலங்களில் ஆங்கிலத்தில் பதிலளிக்கவும். line_name_ta தமிழ்ப் பெயராகவும் line_name_en ஆங்கிலப் பெயராகவும் இருக்கட்டும். ஒட்டுமொத்தச் சுருக்கம் ஒவ்வொரு மொழிக்கும் 3-4 வாக்கியங்கள். ஒவ்வொரு ரேகைக்கும் சுருக்கமான காட்சி கவனிப்பு, ஊக்கமளிக்கும் பாரம்பரியப் பொருள், 1-100 மதிப்பெண் (காட்சி தெளிவு/பாரம்பரிய வாசிப்பு வலிமை; அறிவியல் அளவீடு அல்ல) தமிழ் மற்றும் ஆங்கிலத்தில் கொடுக்கவும். மேடுகள்: குரு, சனி, சூரியன், புதன், சுக்கிரன். தொழில்/செல்வம், உறவு/குடும்பம், நல்வாழ்வு, நடைமுறை நல்வழி ஆகியவற்றைப் பிரித்துக் கூறுங்கள்.

முக்கிய பாதுகாப்பு: மரணம், ஆயுள் நீளம், விபத்து, நோய், கருத்தரிப்பு போன்றவற்றை கணிக்காதீர்கள்; மருத்துவ நோயறிதல், சிகிச்சை அல்லது உறுதியான விதிக் கூற்றுகள் வேண்டாம். நல்வாழ்வு பகுதியில் மருத்துவ ஆலோசனை அல்ல என்பதைத் தெளிவுபடுத்தி பொதுவான சுயபராமரிப்பு மட்டுமே கூறுங்கள். பயமுறுத்தல்/பரிகாரம் விற்பனை/மூடநம்பிக்கையை கட்டாயப்படுத்துதல் கூடாது. இறுதியில் இந்தப் பார்வை கலாசார/பொழுதுபோக்கு நோக்கிலானது என்று பணிவான தமிழில் குறிப்பிடுங்கள்.

கைத் தர அளவீடுகள்: brightness ${geometry.quality.brightness.toFixed(1)}/255; sharpness ${geometry.quality.sharpness.toFixed(1)}; உள்ளங்கை மையம் சார்ந்த landmarks-வழி ரேகை முன்மொழிவுகள் ${JSON.stringify(geometry.lines.map(({ id, points }) => ({ id, points })))}.`;

  try {
    const model = "gemini-3.5-flash-lite";
    const ai = new GoogleGenAI({ apiKey });
    logRequest(requestId, "gemini_request_started", { model });
    const result = await ai.models.generateContent({
      model,
      contents: [{
        role: "user",
        parts: [
          { text: prompt },
          { inlineData: { mimeType: "image/jpeg", data: image.replace(/^data:image\/jpeg;base64,/, "") } },
        ],
      }],
      config: {
        responseMimeType: "application/json",
        responseSchema,
        temperature: 0.65,
      },
    });
    const text = result.text;
    if (!text) {
      logRequest(requestId, "gemini_empty_response", { durationMs: Date.now() - startedAt });
      return errorResponse(requestId, "வாசிப்பைப் பெற முடியவில்லை. சிறிது நேரம் கழித்து மீண்டும் முயலுங்கள்.", 502);
    }
    let reading: unknown;
    try {
      reading = JSON.parse(text);
    } catch (error) {
      logRequest(requestId, "gemini_invalid_json", { error: describeError(error, apiKey), responseCharacters: text.length });
      return errorResponse(requestId, "வாசிப்பை சரியான வடிவில் பெற முடியவில்லை. மீண்டும் முயலுங்கள்.", 502);
    }
    if (!isPalmReading(reading)) {
      logRequest(requestId, "gemini_invalid_shape", { responseCharacters: text.length });
      return errorResponse(requestId, "வாசிப்பை சரிபார்க்க முடியவில்லை. மீண்டும் முயலுங்கள்.", 502);
    }
    const returnedLines = reading.lines as PalmLineResult[];
    const normalizedLines: PalmLineResult[] = lineIds.map((id, index) => {
      const expected = PALM_LINE_NAMES[id];
      const matching = returnedLines.find((line) => line.line_name_en === expected.en) ?? returnedLines[index];
      return { ...matching, line_name_ta: expected.ta, line_name_en: expected.en };
    });
    recordUserReading({
      userId: session.userId,
      requestId,
      handSide,
      dominantHand,
      gender,
      brightness: geometry.quality.brightness,
      sharpness: geometry.quality.sharpness,
      tiltDegrees: geometry.quality.tiltDegrees,
      overallSummaryTa: String(reading.overall_summary_ta),
    });
    logRequest(requestId, "request_succeeded", { durationMs: Date.now() - startedAt, userId: session.userId });
    return Response.json({
      requestId,
      overall_summary_ta: reading.overall_summary_ta,
      overall_summary_en: reading.overall_summary_en,
      lines: normalizedLines.map((line) => ({
        line_name_ta: line.line_name_ta,
        line_name_en: line.line_name_en,
        visual_observation_ta: line.visual_observation_ta,
        life_prediction_ta: line.life_prediction_ta,
        visual_observation_en: line.visual_observation_en,
        life_prediction_en: line.life_prediction_en,
        strength_score: line.strength_score,
      })),
      mounts_analysis_ta: reading.mounts_analysis_ta,
      career_and_wealth_ta: reading.career_and_wealth_ta,
      relationships_and_family_ta: reading.relationships_and_family_ta,
      health_and_wellness_ta: reading.health_and_wellness_ta,
      positive_guidance_ta: reading.positive_guidance_ta,
      disclaimer_ta: DISCLAIMER,
      mounts_analysis_en: reading.mounts_analysis_en,
      career_and_wealth_en: reading.career_and_wealth_en,
      relationships_and_family_en: reading.relationships_and_family_en,
      health_and_wellness_en: reading.health_and_wellness_en,
      positive_guidance_en: reading.positive_guidance_en,
      disclaimer_en: String(reading.disclaimer_en),
    }, {
      headers: { "Cache-Control": "no-store", "X-Request-ID": requestId },
    });
  } catch (error) {
    logRequest(requestId, "request_failed", {
      durationMs: Date.now() - startedAt,
      error: describeError(error, apiKey),
    });
    return errorResponse(requestId, "வாசிப்பை உருவாக்க முடியவில்லை. இணைப்பைச் சரிபார்த்து மீண்டும் முயலுங்கள்.", 502);
  }
}
