"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CandlestickSeries, ColorType, createChart, HistogramSeries, LineSeries, LineStyle, type AutoscaleInfoProvider } from "lightweight-charts";
import { aggregateOHLCV, bollingerBands, calculateSMA, technicalSnapshot } from "@/lib/technicalAnalysis";
import type { OHLCV, TimeFrame } from "@/types/stock";
import { buttonClass, panelClass } from "./ResearchLayout";
import { ParameterInfo } from "./ParameterInfo";
import TechnicalIndicators from "./TechnicalIndicators";

const frames: [TimeFrame, string][] = [["daily", "日足"], ["weekly", "週足"], ["monthly", "月足"]];
const averages = [[5, "#38bdf8"], [25, "#fbbf24"], [75, "#c084fc"], [200, "#fb7185"]] as const;

export type PositionPriceLine = { price: number; title: string; color: string };
const noPositionLines: PositionPriceLine[] = [];

export default function StockChart({ history, positionLines = noPositionLines }: {
  history: OHLCV[];
  positionLines?: PositionPriceLine[];
}) {
  const [frame, setFrame] = useState<TimeFrame>("daily");
  const host = useRef<HTMLDivElement>(null);
  const data = useMemo(() => aggregateOHLCV(history, frame), [history, frame]);
  const indicators = useMemo(() => technicalSnapshot(data), [data]);

  useEffect(() => {
    if (!host.current || !data.length) return;
    const chart = createChart(host.current, {
      autoSize: true, height: 340,
      layout: { background: { type: ColorType.Solid, color: "#020617" }, textColor: "#cbd5e1", attributionLogo: true },
      grid: { vertLines: { color: "#1e293b" }, horzLines: { color: "#1e293b" } },
    });
    const autoscaleInfoProvider: AutoscaleInfoProvider | undefined = positionLines.length ? (original) => {
      const range = original();
      if (range?.priceRange) {
        const prices = positionLines.map(({ price }) => price);
        range.priceRange.minValue = Math.min(range.priceRange.minValue, ...prices);
        range.priceRange.maxValue = Math.max(range.priceRange.maxValue, ...prices);
      }
      return range;
    } : undefined;
    const candles = chart.addSeries(CandlestickSeries, {
      autoscaleInfoProvider,
      upColor: "#34d399", downColor: "#fb7185", borderVisible: false, wickUpColor: "#34d399", wickDownColor: "#fb7185",
    });
    candles.setData(data);
    const volume = chart.addSeries(HistogramSeries, { priceFormat: { type: "volume" } }, 1);
    volume.setData(data.map(({ time, volume, open, close }) => ({
      time, value: volume, color: close >= open ? "#34d399" : "#fb7185",
    })));
    for (const [period, color] of averages) {
      chart.addSeries(LineSeries, { color, lineWidth: 1, priceLineVisible: false, lastValueVisible: false }).setData(calculateSMA(data, period));
    }
    const bands = bollingerBands(data);
    for (const key of ["upper", "lower"] as const) {
      chart.addSeries(LineSeries, { color: "#64748b", lineStyle: LineStyle.Dotted, lineWidth: 1, priceLineVisible: false, lastValueVisible: false })
        .setData(bands.map((bar) => ({ time: bar.time, value: bar[key] })));
    }
    for (const [price, title, color] of [[indicators.support, "支持", "#34d399"], [indicators.resistance, "抵抗", "#fb7185"]] as const) {
      if (price != null) candles.createPriceLine({ price, title, color, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true });
    }
    for (const line of positionLines) {
      candles.createPriceLine({ ...line, lineWidth: 2, lineStyle: LineStyle.Dashed, axisLabelVisible: true });
    }
    chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, data.length - 80), to: data.length + 2 });
    return () => chart.remove();
  }, [data, indicators, positionLines]);

  return (
    <section className={panelClass}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">株価・出来高</h2>
        <div className="flex flex-wrap gap-2">
          {frames.map(([value, label]) => <button key={value} type="button" aria-pressed={frame === value} className={`${buttonClass} aria-pressed:border-blue-400`} onClick={() => setFrame(value)}>{label}</button>)}
        </div>
      </div>
      {data.length ? <div className="min-w-0 overflow-hidden rounded-lg" ref={host} aria-label="ローソク足と出来高のチャート" /> : <p>株価履歴がありません。</p>}
      <div className="my-4 flex flex-wrap gap-3 text-xs text-slate-400">
        {averages.map(([period, color]) => <div key={period} className="inline-flex items-center" style={{ color }}>{period}期間 SMA
          <ParameterInfo metric={`sma${period}`} point={{ value: calculateSMA(data.slice(-period), period).at(-1)?.value ?? null,
            date: history.at(-1)?.time ?? null, source: "FinLens モック株価・選択期間から算出" }} />
        </div>)}
        {positionLines.map(({ title, price, color }) => <span key={title} style={{ color }}>
          {title} {price.toLocaleString("ja-JP", { maximumFractionDigits: 2 })}
        </span>)}
        <span>点線はボリンジャーバンド（20期間・±2σ）</span>
      </div>
      <TechnicalIndicators indicators={indicators} date={history.at(-1)?.time ?? null} />
    </section>
  );
}
