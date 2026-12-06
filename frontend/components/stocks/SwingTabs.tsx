"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { buttonClass } from "./ResearchLayout";

export default function SwingTabs({ discovery, positions }: { discovery: ReactNode; positions: ReactNode }) {
  const id = useId();
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  return <>
    <div role="tablist" aria-label="スイング分析" className="flex flex-wrap gap-2">
      {["銘柄発掘", "保有ポジション分析"].map((label, index) => (
        <button key={label} type="button" role="tab" id={`${id}-tab-${index}`} aria-selected={active === index}
          aria-controls={`${id}-panel-${index}`} tabIndex={active === index ? 0 : -1}
          ref={(button) => { buttons.current[index] = button; }}
          className={`${buttonClass} aria-selected:border-sky-400 aria-selected:bg-sky-950 aria-selected:text-sky-200`}
          onClick={() => setActive(index)}
          onKeyDown={(event) => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
            event.preventDefault();
            const next = event.key === "Home" ? 0 : event.key === "End" ? 1 : 1 - index;
            setActive(next);
            buttons.current[next]?.focus();
          }}>{label}</button>
      ))}
    </div>
    {[discovery, positions].map((content, index) => (
      <div key={index} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`}
        hidden={active !== index} className="space-y-6" tabIndex={0}>{content}</div>
    ))}
  </>;
}
