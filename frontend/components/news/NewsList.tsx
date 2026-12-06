import Link from "next/link";
import { formatNewsDate, newsDirection, type NewsGroup } from "@/lib/marketNews";
import type { NewsArticle } from "@/types/marketNews";
import NewsAssessment from "./NewsAssessment";

export function ArticleText({ article }: { article: NewsArticle }) {
  return <>
    <dl className="grid gap-2 text-sm">
      <div><dt className="font-semibold text-slate-300">デモ資料で確認できる事実</dt><dd className="text-slate-400">{article.facts ?? "確認済みの事実はありません。"}</dd></div>
      <div><dt className="font-semibold text-slate-300">模擬報道内容</dt><dd className="text-slate-400">{article.reported}</dd></div>
      <div><dt className="font-semibold text-slate-300">FinLensによる推定</dt><dd className="text-slate-400">{article.inference ?? "未評価。判断材料が不足しています。"}</dd></div>
    </dl>
    <NewsAssessment article={article} />
  </>;
}

export function NewsList({ groups, compact = false }: { groups: NewsGroup[]; compact?: boolean }) {
  if (!groups.length) return <p className="text-sm text-slate-400">該当するモックニュースはありません。</p>;
  return <ul className="divide-y divide-slate-800">
    {groups.map(({ id, primary, articles }) => <li className="min-w-0 py-3" key={id}>
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
        <span>{formatNewsDate(primary.publishedAt)} JST</span><span>{primary.source.name}</span>
        <span className="text-amber-300">重要度 {primary.assessment.importance ?? "未評価"}</span>
      </div>
      <details className="mt-1">
        <summary className="cursor-pointer text-sm font-semibold leading-relaxed text-slate-100">
          {primary.title}{articles.length > 1 && <span className="ml-1 text-xs font-normal text-sky-300">関連報道 {articles.length}件</span>}
        </summary>
        <div className="mt-3 space-y-3">
          <p className="flex flex-wrap gap-x-2 text-xs text-slate-400">
            {primary.categories.map((category) => <span key={category}>{category}</span>)}
            {primary.sectors.map((sector) => <Link key={sector} className="text-sky-300" href={`/sectors#${encodeURIComponent(sector)}`}>{sector}</Link>)}
            {primary.codes.map((code) => <Link key={code} className="text-sky-300" href={`/stocks/${code}`}>{code}</Link>)}
          </p>
          <ArticleText article={primary} />
          <p className="text-xs text-slate-400">取得日時 {formatNewsDate(primary.fetchedAt)} JST</p>
          <ul className="space-y-1 text-xs text-sky-300">
            {articles.map((article) => <li key={article.id}><Link href={article.source.url}>元記事（モック） · {article.source.name} · {formatNewsDate(article.publishedAt)} JST</Link></li>)}
          </ul>
        </div>
      </details>
      {!compact && <p className="mt-1 text-xs text-slate-400">{primary.categories.join(" · ")} · {primary.sectors.join(" · ")}</p>}
    </li>)}
  </ul>;
}

export function NewsRisk({ groups }: { groups: NewsGroup[] }) {
  const risks = groups.filter(({ primary }) => primary.risk && (primary.assessment.importance ?? 0) >= 3 &&
    ((newsDirection(primary) ?? 0) <= 0 || (primary.assessment.negative ?? 0) >= 3));
  if (!risks.length) return <p className="mb-2 text-xs text-slate-400">ニュースリスク（モック） 該当なし</p>;
  return <details className="mb-3 rounded-lg border border-amber-500/25 p-2 text-xs">
    <summary className="cursor-pointer text-amber-200">ニュースリスク（モック） {risks.length}件</summary>
    <ul className="mt-2 list-inside list-disc space-y-1 text-slate-300">
      {risks.slice(0, 3).map(({ id, primary }) => <li key={id}><Link href={primary.source.url} className="text-sky-300">{primary.title}</Link> · {primary.risk}</li>)}
    </ul>
  </details>;
}
