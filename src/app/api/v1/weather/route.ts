import { NextResponse } from "next/server";

export const runtime = "nodejs";

const TIMEZONE_COORDS: Record<string, { lat: number; lon: number }> = {
  "Asia/Jakarta": { lat: -6.2088, lon: 106.8456 },
  "Asia/Makassar": { lat: -5.1477, lon: 119.4327 },
  "Asia/Jayapura": { lat: -2.5916, lon: 140.669 },
  "Asia/Singapore": { lat: 1.3521, lon: 103.8198 },
  "Asia/Kuala_Lumpur": { lat: 3.139, lon: 101.6869 },
  "Asia/Tokyo": { lat: 35.6762, lon: 139.6503 },
  "Europe/London": { lat: 51.5072, lon: -0.1276 },
  "America/New_York": { lat: 40.7128, lon: -74.006 },
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tz = searchParams.get("tz") || "Asia/Jakarta";
  const coords = TIMEZONE_COORDS[tz] ?? TIMEZONE_COORDS["Asia/Jakarta"]!;

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,weather_code&timezone=auto`;
    const res = await fetch(url, { next: { revalidate: 1800 } });
    if (!res.ok) {
      return NextResponse.json({ available: false }, { status: 200 });
    }
    const data = (await res.json()) as {
      current?: { temperature_2m?: number; weather_code?: number };
    };
    if (
      typeof data.current?.temperature_2m !== "number" ||
      typeof data.current?.weather_code !== "number"
    ) {
      return NextResponse.json({ available: false }, { status: 200 });
    }
    return NextResponse.json(
      {
        available: true,
        temperature: data.current.temperature_2m,
        weatherCode: data.current.weather_code,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=1800, stale-while-revalidate=3600",
        },
      },
    );
  } catch {
    return NextResponse.json({ available: false }, { status: 200 });
  }
}
