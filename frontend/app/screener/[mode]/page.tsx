import { Suspense } from "react";
import Loading from "@/app/loading";
import { NewsRisk } from "@/components/news/NewsList";
import { groupNews, mockNewsSource, relatedNews } from "@/lib/marketNews";
import Link from "next/link";
import DividendScreener from "@/components/stocks/DividendScreener";
import SwingTabs from "@/components/stocks/SwingTabs";
import SwingPositions from "@/components/stocks/SwingPositions";
import { swingSellFactors } from "@/lib/swingSellFactors";
import TradeScreener from "@/components/stocks/TradeScreener";
import { collectObservations } from "@/lib/parameterEvaluation";
import { ResearchLayout } from "@/components/stocks/ResearchLayout";
import { listResearch } from "@/lib/stockData";
import { evaluateStock } from "@/lib/stockEvaluation";

export function generateStaticParams() {
  return ["dividend", "pullback", "swing"].map((mode) => ({ mode }));
}

export default function ScreenerPage({ params }: PageProps<"/screener/[mode]">) {
  return (
    <Suspense fallback={<Loading />}>
      <ScreenerPageContent params={params} />
    </Suspense>
  );
}

async function ScreenerPageContent({ params }: Pick<PageProps<"/screener/[mode]">, "params">) {
  const { mode } = await params;
  if (mode !== "dividend" && mode !== "pullback" && mode !== "swing") {
    return <ResearchLayout title="分析画面が見つかりません"><Link className="text-sky-400" href="/">ホームへ戻る</Link></ResearchLayout>;
  }
  const research = await listResearch();
  if (mode === "dividend") return <ResearchLayout title="割安高配当スクリーニング">
    <DividendScreener research={research.map((row) => ({ stock: row.stock, fundamentals: row.fundamentals, snapshot: collectObservations(row) }))} />
  </ResearchLayout>;
  const swing = mode === "swing";
  const groups = groupNews(await mockNewsSource.listArticles());
  const rows = research.map((row) => ({ snapshot: collectObservations(row), evaluation: evaluateStock(row) }));
  const discovery = <>
    <p className="text-sm text-slate-400">日足で評価しています。銘柄詳細で評価根拠とチャートを確認できます。</p>
    <TradeScreener rows={rows} swing={swing} news={Object.fromEntries(research.map(({ stock }) => [stock.code, <NewsRisk key={stock.code} groups={relatedNews(groups, [stock.code])} />]))} />
  </>;
  return <ResearchLayout title={swing ? "スイングトレード分析" : "押し目銘柄分析"}>
    {swing ? <SwingTabs discovery={discovery} positions={<SwingPositions quotes={research.map((row, index) => ({
      stock: row.stock,
      quoteDate: row.history.at(-1)?.time ?? "",
      factors: swingSellFactors(row, rows[index].snapshot, groups),
    }))} />} /> : discovery}
  </ResearchLayout>;
}
