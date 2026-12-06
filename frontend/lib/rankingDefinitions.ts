import type { CategoryId, MetricId } from "./evaluationDefinitions.ts";

export type RankingGroup = "長期投資" | "配当投資" | "短期投資" | "需給・ニュース";
export type GroupScore = "long" | "short" | "credit";
type Source = { category: CategoryId } | { metric: MetricId; weight: number; category?: CategoryId } | { group: GroupScore };
export type RankingDefinition = {
  label: string;
  group: RankingGroup;
  purpose: string;
  caution: string;
  sources: Source[];
  display: MetricId[];
  links: { href: string; label: string }[];
};
const links = {
  dividend: { href: "/screener/dividend", label: "割安高配当スクリーニング" },
  pullback: { href: "/screener/pullback", label: "押し目分析" },
  swing: { href: "/screener/swing", label: "スイング分析" },
  credit: { href: "/ranking/credit", label: "信用需給ランキング" },
  news: { href: "/news", label: "ニュース分析" },
  market: { href: "/market", label: "市場環境分析" },
  sectors: { href: "/sectors", label: "業種別分析" },
};
export const rankingDefinitions = {
  overall: { label: "総合評価", group: "長期投資", purpose: "財務・収益・成長・割安性・配当・株主還元を横断して長期投資候補を比較します。",
    caution: "長期スコアをそのまま使用します。ニュース・短期売買・信用需給は加算しません。",
    sources: [{ group: "long" }], display: ["roe", "growth", "per", "equity", "buybackYield"], links: [links.sectors] },
  value: { label: "割安株", group: "長期投資", purpose: "利益と資産に対する現在の価格を、自身の過去PERとあわせて比較します。",
    caution: "赤字などでPERが0以下の銘柄は対象外。REITはP/FFOとNAV倍率のデータがないため対象外です。",
    sources: [{ metric: "per", weight: 30, category: "value" }, { metric: "pbr", weight: 25, category: "value" }, { metric: "evEbitda", weight: 25, category: "value" }, { metric: "valuationRelative", weight: 20, category: "value" }],
    display: ["per", "pbr", "evEbitda", "valuationRelative"], links: [links.dividend, links.sectors] },
  yield: { label: "高配当株", group: "配当投資", purpose: "配当利回りと配当負担・減配実績をあわせて、配当収入の候補を探します。",
    caution: "赤字・無配、通常配当を区別できない既知の特別配当は対象外。一般企業は配当性向100%超も対象外です。REITの配当性向は使用しません。",
    sources: [{ metric: "yield", weight: 35, category: "income" }, { metric: "payout", weight: 25, category: "sustainability" }, { metric: "cut", weight: 25, category: "sustainability" }, { metric: "fcfMargin", weight: 15, category: "profitability" }],
    display: ["yield", "payout", "cut", "fcfMargin"], links: [links.dividend] },
  dividendGrowth: { label: "増配期待株", group: "配当投資", purpose: "利益・EPSの成長、配当余力、フリーキャッシュフローから増配余地を比較します。",
    caution: "黒字かつ配当実績が必要です。銀行・保険のFCFは一般企業と比較せず、REITはFFO等の分配余力データがないため対象外です。",
    sources: [{ metric: "epsGrowth", weight: 30, category: "growth" }, { metric: "profitGrowth", weight: 25, category: "growth" }, { metric: "payout", weight: 25, category: "sustainability" }, { metric: "fcfMargin", weight: 20, category: "profitability" }],
    display: ["epsGrowth", "profitGrowth", "payout", "fcfMargin"], links: [links.dividend, links.sectors] },
  health: { label: "財務健全性", group: "長期投資", purpose: "自己資本、負債、営業CF、ネットキャッシュから一般事業会社の財務余力を確認します。",
    caution: "銀行・保険の規制資本とREITのLTV等は現行データにないため、一般企業の基準で代替しません。",
    sources: [{ metric: "equity", weight: 35, category: "health" }, { metric: "current", weight: 20, category: "health" }, { metric: "operatingCashMargin", weight: 25, category: "health" }, { metric: "netCash", weight: 20, category: "health" }],
    display: ["equity", "debt", "operatingCash", "netCash"], links: [links.sectors] },
  credit: { label: "信用需給良好", group: "需給・ニュース", purpose: "信用倍率、買い残と消化日数、倍率推移、日証金貸借・空売り・逆日歩を比較します。",
    caution: "既存の信用需給スコアを共用します。低い倍率だけで高評価にせず、米国株は国内指標の対象外です。",
    sources: [{ group: "credit" }], display: ["creditRatio", "loanRatio", "creditBuyChange", "creditDays"], links: [links.credit, links.market] },
  pullback: { label: "押し目候補", group: "短期投資", purpose: "上昇構造が残る一時的な調整を探します。",
    caution: "25日線が75日線を上回り、終値が直前支持線を下回らないことが必要です。RSI単独で候補にしません。",
    sources: [{ category: "pullback" }, { category: "trend" }, { metric: "trendSpread", weight: 20, category: "trend" }, { metric: "supportGap", weight: 20, category: "pullback" }],
    display: ["trendSpread", "deviation", "rsi", "support", "supportGap"], links: [links.pullback, links.swing] },
  swing: { label: "スイング候補", group: "短期投資", purpose: "短期のトレンド・流動性・出来高・値幅と、該当市場の信用需給を比較します。",
    caution: "長期投資スコアは加算しません。米国株は短期スコアだけで集計し、信用需給の対象となる日本株と評価範囲が異なります。",
    sources: [{ group: "short" }, { group: "credit" }], display: ["adx", "volumeRatio", "turnover", "rr", "creditRatio"], links: [links.swing, links.credit] },
  news: { label: "ニュース好材料", group: "需給・ニュース", purpose: "銘柄に直接関連するニュースの方向と、情報の重要度・信頼性・鮮度を比較します。",
    caution: "既存の重複除外後のニュース・センチメントを使用します。中立以下または評価データなしの銘柄を除き、企業の財務評価に加算しません。",
    sources: [], display: [], links: [links.news, links.market] },
  rising: { label: "評価急上昇", group: "長期投資", purpose: "1週間または1か月前に比べて総合評価が改善した銘柄を抽出します。",
    caution: "保存済みの時点別評価入力が必要です。現在の財務値で過去スコアを逆算しません。",
    sources: [{ metric: "ratingChange", weight: 100 }], display: ["ratingChange", "roe", "growth"], links: [links.sectors] },
  oversold: { label: "売られすぎ", group: "短期投資", purpose: "RSIと価格の下方乖離から、売り圧力が強い銘柄を確認します。",
    caution: "RSI35以下、25日線から6%以上下落、バンド下限以下のうち2条件以上が必要です。星とスコアは売り圧力の強さを示します。",
    sources: [{ metric: "oversoldRsi", weight: 35, category: "momentum" }, { metric: "oversoldDeviation", weight: 35, category: "pullback" }, { metric: "bandGap", weight: 30, category: "volatility" }],
    display: ["rsi", "deviation", "bbLower", "bandGap"], links: [links.pullback, links.market] },
  streak: { label: "連続増配", group: "配当投資", purpose: "連続増配年数、過去の増配率、減配の有無を比較します。",
    caution: "減配実績を反映し、年度の抜けや通常配当が確定しない特別配当を連続増配に含めません。",
    sources: [{ metric: "streak", weight: 45, category: "sustainability" }, { metric: "dividendGrowth", weight: 20, category: "income" }, { metric: "dividendGrowthHistory", weight: 15, category: "income" }, { metric: "cut", weight: 20, category: "sustainability" }],
    display: ["streak", "dividendGrowth", "dividendGrowthHistory", "cut"], links: [links.dividend] },
} satisfies Record<string, RankingDefinition>;

export type RankingId = keyof typeof rankingDefinitions;
export const rankingIds = Object.keys(rankingDefinitions) as RankingId[];
export const periods = { current: ["現在", 0], week: ["1週間", 7], month: ["1か月", 30], quarter: ["3か月", 90], half: ["6か月", 180], year: ["1年", 365] } as const;
export type RankingPeriod = keyof typeof periods;

export function parseRankingId(value: string | null): RankingId {
  return value && Object.hasOwn(rankingDefinitions, value) ? value as RankingId : "overall";
}
