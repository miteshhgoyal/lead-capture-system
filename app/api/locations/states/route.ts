import { NextResponse } from "next/server";
import { getStatesForCountry } from "@/lib/locations/states";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const country = (searchParams.get("country") || "").trim();
  const states = getStatesForCountry(country);

  return NextResponse.json(
    { ok: true, country, states },
    {
      headers: {
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=86400",
      },
    }
  );
}
