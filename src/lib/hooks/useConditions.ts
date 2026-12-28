import { useCallback, useEffect, useState } from "react";
import { ethiopiaDate, type ComputedFacts } from "../facts";

interface Snapshot {
  lat: number;
  lon: number;
  fetchedAt: string;
  facts: ComputedFacts;
}

type Result = { request: string; snapshot: Snapshot | null };

export function useConditions(lat: number, lon: number) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const refresh = useCallback(() => setVersion(v => v + 1), []);
  const request = `${lat}/${lon}/${version}`;

  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(18000)]);
    async function load() {
      try {
        const res = await fetch("/api/conditions", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lat, lon, weatherOnly: true }), signal,
        });
        if (!res.ok) throw new Error();
        const snapshot: Snapshot = await res.json();
        if (snapshot.lat !== lat || snapshot.lon !== lon ||
            snapshot.facts.daily[0]?.date !== ethiopiaDate()) throw new Error();
        if (!controller.signal.aborted) setResult({ request, snapshot });
      } catch {
        if (!controller.signal.aborted) setResult({ request, snapshot: null });
      }
    }
    void load();
    return () => controller.abort();
  }, [lat, lon, request]);

  const current = result?.request === request ? result.snapshot : undefined;
  useEffect(() => {
    if (!current) return;
    function checkAge() {
      if (current && document.visibilityState === "visible" &&
          (current.facts.daily[0].date !== ethiopiaDate() ||
          Date.now() - Date.parse(current.fetchedAt) >= 60 * 60 * 1000)) refresh();
    }
    const timer = setInterval(checkAge, 30000);
    document.addEventListener("visibilitychange", checkAge);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", checkAge);
    };
  }, [current, refresh]);

  return { snapshot: current, loading: current === undefined, error: current === null, refresh };
}
