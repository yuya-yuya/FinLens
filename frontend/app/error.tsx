"use client";

import { buttonClass, ResearchLayout } from "@/components/stocks/ResearchLayout";

export default function RouteError({ retry }: { retry: () => void }) {
  return <ResearchLayout title="画面を読み込めませんでした">
    <button type="button" className={buttonClass} onClick={retry}>再試行</button>
  </ResearchLayout>;
}
