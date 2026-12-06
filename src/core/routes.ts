export const TABS = ["guide", "trackers", "atlas"] as const;
export type Tab = (typeof TABS)[number];

export type Route =
  | { name: "home" }
  | { name: "game"; key: string; tab: Tab; card?: string; area?: string; resume?: string };

/** Parses hashes like `#/g/example-demo.pt-BR/guide?card=c-x`. Anything unknown goes home. */
export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#/, "");
  const [path = "", query = ""] = clean.split("?");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  if (parts[0] !== "g" || !parts[1]) return { name: "home" };

  const tab = (TABS as readonly string[]).includes(parts[2] ?? "") ? (parts[2] as Tab) : "guide";
  const params = new URLSearchParams(query);
  const route: Route = { name: "game", key: parts[1], tab };
  const card = params.get("card");
  const area = params.get("area");
  const resume = params.get("resume");
  if (card) route.card = card;
  if (area) route.area = area;
  if (resume) route.resume = resume;
  return route;
}

export function formatHash(route: Route): string {
  if (route.name === "home") return "#/";
  const params = new URLSearchParams();
  if (route.card) params.set("card", route.card);
  if (route.area) params.set("area", route.area);
  if (route.resume) params.set("resume", route.resume);
  const query = params.toString();
  return `#/g/${encodeURIComponent(route.key)}/${route.tab}${query ? `?${query}` : ""}`;
}
