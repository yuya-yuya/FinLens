import { Suspense } from "react";
import RankingExplorer from "@/components/ranking/RankingExplorer";
import { panelClass, ResearchLayout } from "@/components/stocks/ResearchLayout";
import { loadRankingData } from "@/lib/rankingData";

export default function RankingPage() {
  return <ResearchLayout title="ランキング">
    <Suspense fallback={<p role="status" className={panelClass}>ランキングを読み込み中…</p>}>
      <RankingContent />
    </Suspense>
  </ResearchLayout>;
}

async function RankingContent() {
  return <RankingExplorer dataset={await loadRankingData()} />;
}
