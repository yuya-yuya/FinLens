import { Suspense } from "react";
import Loading from "@/app/loading";
import { NewsList } from "@/components/news/NewsList";
import { groupNews, mockNewsSource, relatedNews } from "@/lib/marketNews";
import { panelClass } from "@/components/stocks/ResearchLayout";
import CreditPanel from "@/components/stocks/CreditPanel";
import { ParameterScope } from "@/components/stocks/ParameterInfo";
import { collectObservations } from "@/lib/parameterEvaluation";
import Link from "next/link";
import StockChart from "@/components/stocks/StockChart";
import StockHeader from "@/components/stocks/StockHeader";
import FundamentalsPanel from "@/components/stocks/FundamentalsPanel";
import EvaluationPanel from "@/components/stocks/EvaluationPanel";
import { ResearchLayout } from "@/components/stocks/ResearchLayout";
import { WatchButton } from "@/components/stocks/Watchlist";
import { stockData } from "@/lib/stockData";
import { evaluateStock } from "@/lib/stockEvaluation";

export async function generateStaticParams() {
  return (await stockData.list()).map(({ code }) => ({ code }));
}

export default function StockDetail({ params }: PageProps<"/stocks/[code]">) {
  return (
    <Suspense fallback={<Loading />}>
      <StockDetailContent params={params} />
    </Suspense>
  );
}

async function StockDetailContent({ params }: Pick<PageProps<"/stocks/[code]">, "params">) {
  const { code } = await params;
  const [research, stocks, articles] = await Promise.all([stockData.research(code), stockData.list(), mockNewsSource.listArticles()]);
  if (!research) return <ResearchLayout title="銘柄データがありません"><Link className="text-sky-400" href="/stocks">銘柄検索へ戻る</Link></ResearchLayout>;
  const { stock, history } = research;
  const peers = stocks.filter((candidate) => candidate.code !== stock.code && candidate.market === stock.market && candidate.sector === stock.sector);
  const snapshot = collectObservations(research);
  return <ParameterScope snapshot={snapshot}><main className="mx-auto max-w-7xl space-y-6 px-4 py-8 lg:px-6">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Link className="text-sm text-sky-400" href="/stocks">← 銘柄検索</Link>
      <WatchButton code={stock.code} />
    </div>
    <StockHeader stock={stock} />
    <StockChart history={history} />
    <EvaluationPanel evaluation={evaluateStock(research)} currency={stock.currency} snapshot={snapshot} />
    <section className={panelClass}>
      <h2 className="text-lg font-semibold">関連ニュース（モック）</h2>
      <NewsList groups={relatedNews(groupNews(articles), [stock.code]).slice(0, 3)} compact />
    </section>
    <CreditPanel snapshot={snapshot} />
    <FundamentalsPanel research={research} peers={peers} />
  </main></ParameterScope>;
}
