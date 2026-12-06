"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";

type SectorTab = { id: string; label: string; content: ReactNode };

export default function SectorTabs({ tabs }: { tabs: SectorTab[] }) {
  const search = useSearchParams();
  const active = tabs.find(({ id }) => id === search.get("sector")) ?? tabs[0];
  const widget = useId();
  const tablist = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = tablist.current;
    const button = list?.querySelector('[aria-selected="true"]');
    if (!list || !button) return;
    const viewport = list.getBoundingClientRect();
    const bounds = button.getBoundingClientRect();
    if (bounds.left < viewport.left) list.scrollLeft += bounds.left - viewport.left;
    if (bounds.right > viewport.right) list.scrollLeft += bounds.right - viewport.right;
  }, [active?.id]);

  if (!active) return null;

  function select(id: string) {
    const url = new URL(window.location.href);
    if (url.searchParams.get("sector") === id && !url.hash) return;
    url.searchParams.set("sector", id);
    url.hash = "";
    window.history.pushState(null, "", url.pathname + url.search);
  }

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    switch (event.key) {
      case "ArrowRight": next = (index + 1) % tabs.length; break;
      case "ArrowLeft": next = (index + tabs.length - 1) % tabs.length; break;
      case "Home": next = 0; break;
      case "End": next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    const { id } = tabs[next];
    document.getElementById(`${widget}-${id}`)?.focus({ preventScroll: true });
    select(id);
  }

  return <>
    <div className="sticky top-0 z-30 -mx-4 min-w-0 border-y border-slate-800 bg-slate-950 px-4 py-2 lg:-mx-6 lg:px-6">
      <div ref={tablist} role="tablist" aria-label="業種の選択" className="flex min-w-0 gap-1 overflow-x-auto overscroll-x-contain pb-1">
        {tabs.map(({ id, label }, index) => (
          <button key={id} id={`${widget}-${id}`} type="button" role="tab" aria-controls={`${widget}-panel`}
            aria-selected={active.id === id} tabIndex={active.id === id ? 0 : -1}
            onClick={() => select(id)} onKeyDown={(event) => onTabKey(event, index)}
            className="min-w-28 shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-sm text-slate-300 aria-selected:bg-blue-700 aria-selected:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-400">
            {label}
          </button>
        ))}
      </div>
    </div>
    <div key={active.id} id={`${widget}-panel`} role="tabpanel" aria-labelledby={`${widget}-${active.id}`} tabIndex={0}>
      {active.content}
    </div>
  </>;
}
