import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { gunzip } from "node:zlib";

export type District = { woreda: string; zone: string; region: string };
type Polygon = District & {
  bounds: [number, number, number, number];
  rings: number[][];
};

const decompress = promisify(gunzip);
let boundaries: Promise<Polygon[]> | undefined;

async function loadBoundaries(): Promise<Polygon[]> {
  const compressed = await readFile(join(process.cwd(), "data", "woredas.json.gz"));
  return JSON.parse((await decompress(compressed)).toString("utf8"));
}

// Each closed ring starts with absolute longitude, latitude in microdegrees
// followed by deltas. Even-odd crossings exclude holes. A point exactly on
// any segment has no unique district, including edges along an interior ring.
function contains(rings: number[][], x: number, y: number): boolean | null {
  let inside = false;
  for (const ring of rings) {
    let ax = ring[0], ay = ring[1];
    for (let i = 2; i < ring.length; i += 2) {
      const dx = ring[i], dy = ring[i + 1];
      const bx = ax + dx, by = ay + dy;
      const cross = dx * (y - ay) - dy * (x - ax);
      if (cross === 0 && x >= Math.min(ax, bx) && x <= Math.max(ax, bx) &&
          y >= Math.min(ay, by) && y <= Math.max(ay, by)) return null;
      if ((ay > y) !== (by > y) && (cross > 0) === (dy > 0)) inside = !inside;
      ax = bx;
      ay = by;
    }
  }
  return inside;
}

export async function districtAt(lat: number, lon: number): Promise<District | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const x = Math.round(lon * 1_000_000), y = Math.round(lat * 1_000_000);
  boundaries ??= loadBoundaries();
  let match: District | null = null;
  for (const polygon of await boundaries) {
    const [west, south, east, north] = polygon.bounds;
    if (x < west || x > east || y < south || y > north) continue;
    const inside = contains(polygon.rings, x, y);
    if (inside === null || (inside && match)) return null;
    if (inside) {
      const { woreda, zone, region } = polygon;
      match = { woreda, zone, region };
    }
  }
  return match;
}
