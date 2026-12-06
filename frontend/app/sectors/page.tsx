import { Suspense } from "react";
import Link from "next/link";
import { NewsList } from "@/components/news/NewsList";
import { panelClass, ResearchLayout } from "@/components/stocks/ResearchLayout";
import SectorTabs from "@/components/stocks/SectorTabs";
import { groupNews, mockNewsSource, relatedNews, sentiment } from "@/lib/marketNews";
import { stockData } from "@/lib/stockData";

const sectors = [
  { id: "transport", label: "輸送用機器" },
  { id: "banks", label: "銀行業" },
  { id: "real-estate", label: "不動産業" },
  { id: "technology", label: "Technology" },
];

export default function SectorsPage() {
  return <ResearchLayout title="業種別分析">
    <Suspense fallback={<p role="status" className={panelClass}>業種別分析を読み込み中…</p>}>
      <SectorContent />
    </Suspense>
  </ResearchLayout>;
}

async function SectorContent() {
  const [articles, stocks] = await Promise.all([mockNewsSource.listArticles(), stockData.list()]);
  const groups = groupNews(articles);
  const tabs = sectors.map(({ id, label }) => {
    const news = relatedNews(groups, [], label);
    const score = sentiment(news);
    return { id, label, content: <section className={panelClass}>
      <h2 className="text-lg font-semibold">{label}</h2>
      <p className="my-2 text-sm text-slate-400">ニュース・センチメント {score.score == null ? "未評価" : `${score.score}/100 · ${score.label}`}</p>
      <p className="mb-3 flex flex-wrap gap-2 text-sm">{stocks.filter((stock) => stock.sector === label).map(({ code, name }) =>
        <Link className="text-sky-300" key={code} href={`/stocks/${code}`}>{name}</Link>)}</p>
      <NewsList groups={news} compact />
    </section> };
  });
  return <SectorTabs tabs={tabs} />;
}
