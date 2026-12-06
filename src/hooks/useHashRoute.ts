import { useCallback, useEffect, useState } from "react";
import { formatHash, parseHash, type Route } from "@/core/routes.ts";

/** The current hash route, kept in sync with back and forward navigation. */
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
