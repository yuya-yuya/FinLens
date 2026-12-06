"use client";

import { buttonClass, panelClass, ResearchLayout } from "@/components/stocks/ResearchLayout";

export default function RankingError({ retry }: { retry: () => void }) {
  return <ResearchLayout title="ランキング"><section className={panelClass}>
    <p role="alert" className="mb-3 text-sm text-rose-300">ランキングを読み込めませんでした。</p>
    <button type="button" className={buttonClass} onClick={retry}>再試行</button>
  </section></ResearchLayout>;
}
