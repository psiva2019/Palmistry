import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Google sign-in is disabled. The app is available without an account." },
    { status: 403 },
  );
}
