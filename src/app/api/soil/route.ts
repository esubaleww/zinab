import { z } from "zod";
import { SoilRateLimit } from "@/lib/connectors/soilCache";
import { getSoil } from "@/lib/services/soil";
import { inServiceArea } from "@/lib/places";

const location = z.object({ lat: z.number(), lon: z.number() }).strict();
const headers = { "Cache-Control": "private, no-store" };

export async function POST(req: Request) {
  const input = location.safeParse(await req.json().catch(() => null));
  if (!input.success || !inServiceArea(input.data.lat, input.data.lon))
    return Response.json({ error: "invalid_location" }, { status: 400, headers });

  const { lat, lon } = input.data;
  try {
    const { source, ph, clayPct, sandPct } = await getSoil(lat, lon);
    return Response.json({ lat, lon, source, ph, clayPct, sandPct }, { headers });
  } catch (error) {
    if (error instanceof SoilRateLimit)
      return Response.json({ error: "soil_busy" }, { status: 429, headers: { ...headers, "Retry-After": "60" } });
    return Response.json({ error: "soil_unavailable" }, { status: 503, headers });
  }
}
