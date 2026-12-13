import { NextResponse } from "next/server";
import { z } from "zod";
import { encryptSession, getSessionCookieOptions, verifyGoogleIdToken } from "@/lib/auth";
import { getRecentUserReadings, upsertGoogleUser } from "@/lib/db";

export const runtime = "nodejs";

const bodySchema = z.object({
  credential: z.string().min(20),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "செல்லுபடியாகாத Google உள்நுழைவுத் தகவல்." }, { status: 400 });
    }

    const profile = await verifyGoogleIdToken(parsed.data.credential);
    const user = upsertGoogleUser(profile);
    const recentReadings = getRecentUserReadings(user.id, 5);
    const sessionToken = encryptSession({
      userId: user.id,
      sub: user.google_sub,
      email: user.email,
      name: user.name,
      picture: user.picture,
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        picture: user.picture,
        readingCount: user.reading_count,
        lastReadingAt: user.last_reading_at,
        preferredGender: user.preferred_gender,
        preferredDominantHand: user.preferred_dominant_hand,
      },
      recentReadings,
    });

    response.cookies.set({
      ...getSessionCookieOptions(),
      value: sessionToken,
    });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Google verification error";
    console.error("[Palmistry] Google auth failed:", {
      message,
      hasClientId: Boolean(process.env.GOOGLE_CLIENT_ID?.trim() || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()),
      hasEncryptionSecret: Boolean(process.env.APP_ENCRYPTION_SECRET?.trim()),
    });
    return NextResponse.json(
      { error: "Google உள்நுழைவைச் சரிபார்க்க முடியவில்லை.", code: message },
      { status: 401 },
    );
  }
}
