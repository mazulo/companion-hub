import { useCallback, useEffect, useState } from "react";

export const TABS = ["guide", "trackers", "atlas"] as const;
export type Tab = (typeof TABS)[number];

export type Route =
  | { name: "home" }
  | { name: "game"; key: string; tab: Tab; card?: string; area?: string };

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
  if (card) route.card = card;
  if (area) route.area = area;
  return route;
}

export function formatHash(route: Route): string {
  if (route.name === "home") return "#/";
  const params = new URLSearchParams();
  if (route.card) params.set("card", route.card);
  if (route.area) params.set("area", route.area);
  const query = params.toString();
  return `#/g/${encodeURIComponent(route.key)}/${route.tab}${query ? `?${query}` : ""}`;
}

export function useHashRoute(): [Route, (route: Route, options?: { replace?: boolean }) => void] {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const navigate = useCallback((next: Route, options?: { replace?: boolean }) => {
    const hash = formatHash(next);
    if (options?.replace) window.history.replaceState(null, "", hash);
    else window.history.pushState(null, "", hash);
    setRoute(parseHash(hash));
  }, []);

  return [route, navigate];
}
