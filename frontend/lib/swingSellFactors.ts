import { relatedNews, sentiment, type NewsGroup } from "./marketNews";
import type { EvaluationSnapshot } from "./parameterEvaluation";
import type { SellFactor } from "./swingPositions";
import type { StockResearch } from "../types/stockResearch";

function pressure(value: number | null, threshold: number): SellFactor["pressure"] {
  return value == null ? null : value >= threshold ? 1 : value <= -threshold ? -1 : 0;
}

export function swingSellFactors(row: StockResearch, snapshot: EvaluationSnapshot, news: NewsGroup[]): SellFactor[] {
  const { stock, benchmark, fundamentals } = row;
  const { deviation, histogram, rsi, creditBuyChange, creditRatio } = snapshot.observations;
  const trend = deviation?.value ?? null;
  const momentum = histogram?.value ?? null;
  const rsiValue = rsi?.value ?? null;
  const buyChange = creditBuyChange?.value ?? null;
  const ratio = creditRatio?.value ?? null;
  const start = benchmark[0]?.close;
  const end = benchmark.at(-1)?.close;
  const marketReturn = start && end != null ? (end / start - 1) * 100 : null;
  const groups = relatedNews(news, [stock.code], stock.sector);
  const outlook = sentiment(groups);
  const f = (value: number | null) => value == null ? "データなし" : value.toFixed(2);
  const technical = trend == null || momentum == null ? null
    : trend < 0 && momentum < 0 ? 1 : trend > 0 && momentum > 0 ? -1 : 0;
  return [
    {
      label: "テクニカル",
      pressure: technical,
      reason: `25日移動平均からの乖離 ${f(trend)}%、MACDヒストグラム ${f(momentum)}、RSI ${f(rsiValue)}。`,
      risk: rsiValue != null && rsiValue >= 70 ? "RSIが70以上で、上昇後の反落に注意が必要です。"
        : technical === 1 ? "25日線割れと負のMACDヒストグラムが重なり、下落が続く可能性があります。"
        : technical == null ? "テクニカル指標が不足しています。" : undefined,
    },
    {
      label: "信用需給",
      pressure: pressure(buyChange, 5),
      reason: `信用買い残の前週比 ${f(buyChange)}%、信用倍率 ${f(ratio)} 倍。`,
      risk: buyChange == null ? "信用買い残の増減を確認できません。"
        : buyChange >= 5 || (ratio != null && ratio >= 5) ? "信用買いの返済売りが上値を抑える可能性があります。" : undefined,
    },
    {
      label: "市場環境",
      pressure: pressure(marketReturn == null ? null : -marketReturn, 2),
      reason: `${stock.market === "JP" ? "国内" : "米国"}の模擬市場指数の20日騰落率 ${f(marketReturn)}%。`,
      risk: marketReturn == null ? "市場指数の推移を確認できません。"
        : marketReturn <= -2 ? "市場全体の下落が個別銘柄にも波及する可能性があります。"
        : fundamentals?.eventDays != null && fundamentals.eventDays <= 5 ? "模擬決算日が近く、発表前後に価格が飛ぶ可能性があります。" : undefined,
    },
    {
      label: "ニュース",
      pressure: pressure(outlook.score == null ? null : 50 - outlook.score, 6),
      reason: groups.length ? `関連ニュース ${groups.length}件（評価可能 ${outlook.known}件）、センチメント ${outlook.label}。主要材料「${groups[0].primary.title}」。` : "銘柄・業種に関連する模擬ニュースがありません。",
      risk: groups.find(({ primary }) => primary.risk)?.primary.risk ?? (outlook.score == null ? "ニュースから売り圧力を判定できません。" : undefined),
    },
  ];
}
