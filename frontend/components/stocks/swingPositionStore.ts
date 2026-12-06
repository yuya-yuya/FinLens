"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { PositionBook } from "@/lib/swingPositions";

const key = "finlens.swingPositions.v1";
const change = "finlens:swingPositions";
const empty: PositionBook = { trades: [], plans: {} };

function read() {
  try { return localStorage.getItem(key); }
  catch { return null; }
}

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(change, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(change, refresh);
  };
}

function parse(raw: string | null): PositionBook {
  try {
    const saved = JSON.parse(raw ?? "null");
    if (Array.isArray(saved?.trades) && saved.plans && typeof saved.plans === "object") return saved;
  } catch {}
  return empty;
}

export function usePositionBook() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => parse(raw), [raw]);
}

export function updatePositionBook(update: (current: PositionBook) => PositionBook) {
  try {
    const current = parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify(update(current)));
    window.dispatchEvent(new Event(change));
    return null;
  } catch (error) {
    return error instanceof Error && error.name === "PositionInputError"
      ? error.message : "ブラウザーに保存できませんでした。保存設定を確認してください。";
  }
}
