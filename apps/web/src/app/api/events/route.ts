import { events } from "@/lib/events";
import { handle, ok } from "@/lib/http";

export const GET = handle(async () =>
  ok(events.map((e) => ({ slug: e.slug, name: e.name, region: e.region, levels: e.levels, tagline: e.tagline, simulation: e.simulation }))),
);
