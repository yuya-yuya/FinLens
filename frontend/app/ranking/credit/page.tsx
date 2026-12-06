import Ranking from "@/components/stocks/Ranking";
import { ResearchLayout } from "@/components/stocks/ResearchLayout";
import { listResearch } from "@/lib/stockData";
import { collectObservations } from "@/lib/parameterEvaluation";

export default async function CreditRankingPage() {
  return <ResearchLayout title="信用需給ランキング"><Ranking snapshots={(await listResearch()).map(collectObservations)} creditOnly /></ResearchLayout>;
}
