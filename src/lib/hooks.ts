"use client";
import { useCallback, useSyncExternalStore } from "react";

/** Subscribes to a CSS media query. Server render and hydration assume `false`. */
export function useMediaQuery(q: string): boolean {
  const subscribe = useCallback(
    (cb: () => void) => {
      const mq = window.matchMedia(q);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    [q],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(q).matches,
    () => false,
  );
}

export function useReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

export type WebGLSupport = "unknown" | "supported" | "unsupported";
type WebGLState = { support: WebGLSupport; lowPower: boolean };

const SERVER_WEBGL: WebGLState = { support: "unknown", lowPower: false };
let probed: WebGLState | null = null;

function probeWebGL(): WebGLState {
  if (probed) return probed;
  let ok = false;
  try {
    const c = document.createElement("canvas");
    ok = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    ok = false;
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowPower = (window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 768) || (nav.deviceMemory !== undefined && nav.deviceMemory <= 2);
  const forced = new URLSearchParams(window.location.search).get("webgl") === "off"; // test hook
  probed = { support: ok && !forced ? "supported" : "unsupported", lowPower };
  return probed;
}

const noopSubscribe = () => () => {};

/**
 * Detects WebGL availability and constrained devices (coarse pointer + small screen or low memory).
 * Returns "unknown" during server render and hydration, then the probed (cached) result.
 */
export function useWebGL(): WebGLState {
  return useSyncExternalStore(noopSubscribe, probeWebGL, () => SERVER_WEBGL);
}
