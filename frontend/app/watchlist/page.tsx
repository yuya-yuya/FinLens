import { ResearchLayout } from "@/components/stocks/ResearchLayout";
import Watchlist from "@/components/stocks/Watchlist";
import { groupNews, mockNewsSource } from "@/lib/marketNews";
import { collectObservations } from "@/lib/parameterEvaluation";
import { listResearch } from "@/lib/stockData";

export default async function WatchlistPage() {
  const [research, articles] = await Promise.all([listResearch(), mockNewsSource.listArticles()]);
  return <ResearchLayout title="ウォッチリスト"><Watchlist stocks={research.map(({ stock }) => stock)}
    snapshots={research.map(collectObservations)} news={groupNews(articles)} /></ResearchLayout>;
}
