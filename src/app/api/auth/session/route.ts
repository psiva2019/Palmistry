import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { getRecentUserReadings, getUserById } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ user: null, recentReadings: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  const user = getUserById(session.userId);
  if (!user) {
    return NextResponse.json({ user: null, recentReadings: [] }, { headers: { "Cache-Control": "no-store" } });
  }

  const recentReadings = getRecentUserReadings(user.id, 5);
  return NextResponse.json(
    {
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
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
