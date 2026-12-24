import { useEffect, useState } from "react";
import type { Place } from "../places";
import type { District } from "../woredas";

type Lookup = { lat: number; lon: number; district: District | null };

// Look up the label independently of the weather. A delayed response for an
// earlier pin must never rename the currently selected field.
export function useDistrict(place: Place | null | undefined, delay = 0) {
  const lat = place?.lat;
  const lon = place?.lon;
  const [result, setResult] = useState<Lookup | null>(null);

  useEffect(() => {
    if (lat == null || lon == null) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      let district: District | null = null;
      try {
        const response = await fetch("/api/district", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lat, lon }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(6000)]),
        });
        if (response.ok) district = (await response.json()).district ?? null;
      } catch {
        // Missing boundaries must not block selecting a point or its forecast.
      }
      if (!controller.signal.aborted) setResult({ lat, lon, district });
    }, delay);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [lat, lon, delay]);

  return result && result.lat === lat && result.lon === lon ? result.district : undefined;
}
