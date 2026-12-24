import { searchPlaces } from "@/lib/geocode";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q")?.trim().replace(/\s+/gu, " ") ?? "";
  const language = searchParams.get("lang") ?? "en";
  if (
    query.length < 2 || query.length > 100 ||
    (language !== "en" && language !== "am" && language !== "om")
  ) {
    return Response.json({ error: "Invalid search" }, { status: 400 });
  }

  try {
    const results = await searchPlaces(query, language);
    if (!results) {
      return Response.json(
        { error: "Please retry" },
        { status: 429, headers: { "Retry-After": "1" } },
      );
    }
    return Response.json({ results });
  } catch {
    return Response.json({ error: "Search unavailable" }, { status: 502 });
  }
}
