import { z } from "zod";
import { computeFacts, ethiopiaDate } from "@/lib/facts";
import { inServiceArea } from "@/lib/places";
import { getConditions } from "@/lib/services/conditions";

const location = z.object({ lat: z.number(), lon: z.number(), weatherOnly: z.boolean().optional() }).strict();

export async function POST(req: Request) {
  const input = location.safeParse(await req.json().catch(() => null));
  if (!input.success || !inServiceArea(input.data.lat, input.data.lon))
    return Response.json({ error: "invalid_location" }, { status: 400 });

  const { lat, lon } = input.data;
  try {
    const data = await getConditions(lat, lon, input.data.weatherOnly);
    const facts = computeFacts(data);
    if (facts.daily[0]?.date !== ethiopiaDate()) throw new Error("Forecast expired");
    return Response.json({ lat, lon, fetchedAt: data.fetchedAt, facts }, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return Response.json({ error: "forecast_unavailable" }, { status: 503 });
  }
}
