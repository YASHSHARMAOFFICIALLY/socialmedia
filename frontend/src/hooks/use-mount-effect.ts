import { useEffect } from "react";

/** One-time sync with something outside React (a redirect, a DOM API) when the component mounts. */
export function useMountEffect(effect: () => void | (() => void)) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on mount by design
  useEffect(effect, []);
}
