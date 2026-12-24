import { useEffect, useState } from "react";
import type { SoilProfile } from "../types";

type Profile = Pick<SoilProfile, "source" | "ph" | "clayPct" | "sandPct">;
type Result = {
  point: string;
  attempt: number;
  profile?: Profile;
  error?: "busy" | "unavailable";
};

export function useSoil(lat: number, lon: number) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result>();
  const point = `${lat}/${lon}`;

  useEffect(() => {
    const controller = new AbortController();
    function fail(error: "busy" | "unavailable") {
      if (!controller.signal.aborted) setResult(prev => ({
        point, attempt, profile: prev?.point === point ? prev.profile : undefined, error,
      }));
    }
    async function load() {
      try {
        const res = await fetch("/api/soil", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lat, lon }),
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(16_000)]),
        });
        if (!res.ok) return fail(res.status === 429 ? "busy" : "unavailable");
        const data = await res.json();
        if (data.lat !== lat || data.lon !== lon) throw new Error("Soil point mismatch");
        if (!controller.signal.aborted) setResult({ point, attempt, profile: data });
      } catch {
        fail("unavailable");
      }
    }
    void load();
    return () => controller.abort();
  }, [lat, lon, point, attempt]);

  const current = result?.point === point ? result : undefined;
  const loading = current?.attempt !== attempt;
  return {
    profile: current?.profile, loading, error: loading ? undefined : current?.error,
    retry: () => setAttempt(n => n + 1),
  };
}

export type SoilState = ReturnType<typeof useSoil>;
