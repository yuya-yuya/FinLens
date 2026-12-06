"use client";

import { CompactStars, InfoPopover } from "@/components/stocks/ParameterInfo";
import { freshness, newsAsOf, reliability } from "@/lib/marketNews";
import type { NewsArticle } from "@/types/marketNews";

const definitions = {
  positive: ["ポジティブ度", "関連する市場や業種の上振れ要因の強さ", ["ほぼなし", "限定的", "中程度", "大きい", "非常に大きい"], "上振れと下振れは同時に起き得ます。"],
  negative: ["ネガティブ度", "関連する市場や業種の下振れ要因の強さ", ["ほぼなし", "限定的", "中程度", "大きい", "非常に大きい"], "方向は市場や銘柄によって異なります。"],
  importance: ["重要度", "市場への波及範囲と影響の大きさ", ["限定的な参考情報", "一部企業", "業種内", "複数業種・重要企業", "市場全体・主要政策"], "重要度が高くても価格変化の方向は決まりません。"],
  reliability: ["信頼性", "情報源と一次資料の確認状況", ["未確認", "単一の間接情報", "出典明示の報道", "一次資料を参照", "一次発表"], "出典の信頼性は、独立した事実検証の結果と同義ではありません。"],
  relevance: ["関連性", "対象市場・業種・銘柄との結び付き", ["遠い", "間接的", "一部関連", "直接関連", "中心的関係"], "関連性は現在表示しているデモ市場の範囲です。"],
  freshness: ["鮮度", "モック分析基準時点からの公開経過時間", ["168時間超", "72時間超〜168時間", "36時間超〜72時間", "12時間超〜36時間", "12時間以内"], "記事が新しくても事象自体が新しいとは限りません。"],
  surprise: ["サプライズ度", "事前予想と観測値の乖離の大きさ", ["一致", "小差", "中程度の差", "大差", "例外的な乖離"], "明示された予想や比較基準がない場合は未評価です。"],
  horizon: ["想定される影響期間", "影響が波及すると見込む時間軸", ["当日", "数営業日", "数週間", "数か月", "半年以上"], "期間が長いほどポジティブという意味ではありません。"],
  pricedIn: ["市場への織り込み状況（推定）", "期待が価格に反映された程度", ["ほぼ未反映", "反映が限定的", "一部反映", "相当程度反映", "概ね反映"], "事前予想と価格反応の両方が確認できる場合に推定します。"],
} satisfies Record<string, [string, string, string[], string]>;

export function newsMetric(article: NewsArticle, id: keyof typeof definitions) {
  if (id === "reliability") return { grade: reliability(article), reason: `デモ出典の分類は「${article.source.evidence}」です。` };
  if (id === "freshness") {
    const grade = freshness(article, newsAsOf);
    const hours = Math.round((Date.parse(newsAsOf) - Date.parse(article.publishedAt)) / 3_600_000);
    return { grade, reason: grade == null ? "公開日時を確認できません。" : `モック基準時点で公開から約${hours}時間です。` };
  }
  return { grade: article.assessment[id], reason: article.assessment.reason[id] ?? "判断材料が不足しています。" };
}

export default function NewsAssessment({ article }: { article: NewsArticle }) {
  return <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
    {(Object.keys(definitions) as (keyof typeof definitions)[]).map((id) => {
      const [name, meaning, levels, caution] = definitions[id];
      const { grade, reason } = newsMetric(article, id);
      return <div className="min-w-0 rounded-lg bg-slate-950 p-2" key={id}>
        <dt className="flex flex-wrap items-center gap-1 text-xs text-slate-300">{name}
          <InfoPopover title={name}>
            <div className="space-y-2 text-xs leading-relaxed">
              <p>{meaning}</p>
              <ol>{levels.map((level, index) => <li key={level}>★{index + 1} {level}</li>)}</ol>
              <p>現在の評価理由 {reason}</p><p>注意点 {caution}</p>
            </div>
          </InfoPopover>
        </dt>
        <dd className="mt-1 text-xs">
          <CompactStars stars={grade} label={grade == null ? undefined : levels[grade - 1]} />{grade != null && <span className="ml-1 text-slate-300">{levels[grade - 1]}</span>}
        </dd>
      </div>;
    })}
  </dl>;
}
