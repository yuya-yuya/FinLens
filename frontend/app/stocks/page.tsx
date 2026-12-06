import StockSearch from "@/components/stocks/StockSearch";
import { collectObservations } from "@/lib/parameterEvaluation";
import { listResearch } from "@/lib/stockData";

export default async function StocksPage() {
  return <StockSearch snapshots={(await listResearch()).map(collectObservations)} />;
}
