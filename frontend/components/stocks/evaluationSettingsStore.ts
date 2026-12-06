"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseSettings, type EvaluationSettings } from "@/lib/parameterEvaluation";

const key = "finlens.evaluation.v1";
const eventName = "finlens:evaluation";
function read() {
  try { return localStorage.getItem(key); }
  catch { return null; }
}
function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(eventName, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(eventName, refresh);
  };
}
export function useEvaluationSettings() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => parseSettings(raw), [raw]);
}
export function writeEvaluationSettings(settings: EvaluationSettings) {
  try {
    localStorage.setItem(key, JSON.stringify(settings));
    window.dispatchEvent(new Event(eventName));
    return true;
  } catch {
    return false;
  }
}
