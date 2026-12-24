import { z } from "zod";
import { inServiceArea } from "@/lib/places";
import { districtAt } from "@/lib/woredas";

const point = z.object({ lat: z.number(), lon: z.number() }).strict();

export async function POST(request: Request) {
  const input = point.safeParse(await request.json().catch(() => null));
  const headers = { "Cache-Control": "private, no-store" };
  if (!input.success || !inServiceArea(input.data.lat, input.data.lon)) {
    return Response.json({ error: "invalid_location" }, { status: 400, headers });
  }
  try {
    const { lat, lon } = input.data;
    return Response.json({ district: await districtAt(lat, lon) }, { headers });
  } catch {
    return Response.json({ error: "district_unavailable" }, { status: 503, headers });
  }
}
