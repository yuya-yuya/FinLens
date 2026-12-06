import type { MetricId } from "@/lib/evaluationDefinitions";
import type { ParameterPoint } from "./ParameterInfo";
import type { technicalSnapshot } from "@/lib/technicalAnalysis";
import { formatMetric, MetricGrid } from "./ResearchLayout";

export default function TechnicalIndicators({ indicators: t, date }: { indicators: ReturnType<typeof technicalSnapshot>; date: string | null }) {
  const row = (label: string, id: MetricId, value: number | null | undefined, unit = "", digits = 2): [string, string, MetricId, ParameterPoint] =>
    [label, formatMetric(value, unit, digits), id, { value: value ?? null, date, source: "FinLens モック株価・選択期間から算出" }];
  return <MetricGrid entries={[
    row("RSI (14)", "rsi", t.rsi), row("MACD (12, 26)", "macd", t.macd),
    row("MACD シグナル (9)", "signal", t.signal), row("MACD ヒストグラム", "histogram", t.histogram),
    row("BB 上限", "bbUpper", t.bands?.upper), row("BB 中心", "bbMiddle", t.bands?.middle), row("BB 下限", "bbLower", t.bands?.lower),
    row("ATR (14)", "atr", t.atr), row("ADX (14)", "adx", t.adx), row("OBV", "obv", t.obv, "株", 0),
    row("直前20期間の平均出来高", "avgVolume", t.averageVolume, "株", 0), row("出来高倍率", "volumeRatio", t.volumeRatio, "倍"),
    row("サポート（直前20期間安値）", "support", t.support), row("レジスタンス（直前20期間高値）", "resistance", t.resistance),
    ["直近の5/25期間クロス", t.cross ? `${t.cross.kind} (${t.cross.time})` : "シグナルなし"],
  ]} />;
}
