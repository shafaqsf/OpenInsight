import { NextResponse } from "next/server";

/** Dev-only endpoint that always fails, used to demo network-error detection. */
export async function POST() {
  return NextResponse.json({ error: "simulated failure" }, { status: 500 });
}
