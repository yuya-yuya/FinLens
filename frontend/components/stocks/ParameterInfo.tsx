"use client";

import { createContext, useContext, useId, useRef, type ReactNode } from "react";
import { Info } from "lucide-react";
import { classifySector, definition, labels, type MetricId } from "@/lib/evaluationDefinitions";
import { assessMetric, assessSnapshot, ruleBoundaries, ruleFor, type EvaluationSnapshot, type MetricReport } from "@/lib/parameterEvaluation";
import { useEvaluationSettings } from "./evaluationSettingsStore";

type Scope = { snapshot: EvaluationSnapshot; reports: Record<MetricId, MetricReport> };
const MetricContext = createContext<Scope | null>(null);

export function useMetricScope() {
  return useContext(MetricContext);
}

export function ParameterScope({ snapshot, children }: { snapshot: EvaluationSnapshot; children: ReactNode }) {
  const settings = useEvaluationSettings();
  return <MetricContext.Provider value={{ snapshot, reports: assessSnapshot(snapshot, settings).reports }}>{children}</MetricContext.Provider>;
}

const format = (value: number | null | undefined, unit = "") => value == null ? "—" : `${value.toLocaleString("ja-JP", { maximumFractionDigits: 4 })}${unit}`;
export function CompactStars({ stars, label }: { stars: number | null; label?: string }) {
  return stars == null ? <span className="text-xs text-slate-400">未評価</span> :
    <span className="whitespace-nowrap text-xs text-amber-300" aria-label={`${stars}/5 ${label ?? labels[stars]}`}>
      {"★".repeat(stars)}<span className="text-slate-500">{"☆".repeat(5 - stars)}</span>
    </span>;
}

export type ParameterPoint = { value: number | null; date: string | null; source: string };
type InfoProps = {
  metric: MetricId;
  point?: ParameterPoint;
  report?: MetricReport;
  current?: ReactNode;
  recommendation?: string;
  onApply?: () => void;
  onReset?: () => void;
  showStars?: boolean;
};

export function InfoPopover({ title, children, actions }: { title: string; children: ReactNode; actions?: (popoverId: string) => ReactNode }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const place = () => {
    const box = trigger.current?.getBoundingClientRect();
    const surface = popover.current;
    if (!box || !surface) return;
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight;
    const width = Math.min(420, viewportWidth - 24);
    const below = viewportHeight - box.bottom - 16;
    const above = box.top - 16;
    const useSheet = viewportWidth < 640 || Math.max(below, above) < 220;
    const useAbove = !useSheet && below < 330 && above > below;
    surface.style.width = `${width}px`;
    surface.style.left = `${useSheet ? (viewportWidth - width) / 2 : Math.min(viewportWidth - width - 12, Math.max(12, box.left))}px`;
    surface.style.top = useSheet || useAbove ? "auto" : `${box.bottom + 6}px`;
    surface.style.bottom = useSheet ? "12px" : useAbove ? `${viewportHeight - box.top + 6}px` : "auto";
    surface.style.maxHeight = `${useSheet ? Math.min(viewportHeight - 24, 620) : useAbove ? above : below}px`;
  };

  return <>
    <button type="button" ref={trigger} popoverTarget={id} aria-label={`${title}の説明`}
      className="inline-flex size-6 shrink-0 items-center justify-center rounded text-sky-400 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-sky-400" onClick={place}>
      <Info size={15} aria-hidden="true" />
    </button>
    <div id={id} ref={popover} popover="auto" role="dialog" aria-labelledby={`${id}-title`}
      className="fixed m-0 max-w-[calc(100vw-24px)] overflow-y-auto overscroll-contain rounded-xl border border-slate-600 bg-slate-950 p-4 text-sm text-slate-200 shadow-2xl [overflow-wrap:anywhere]">
      <div className="mb-3 flex items-start justify-between gap-3">
        <h3 id={`${id}-title`} className="font-semibold text-white">{title}</h3>
        <button type="button" popoverTarget={id} popoverTargetAction="hide" className="shrink-0 rounded px-2 py-1 text-xs text-sky-300 hover:bg-slate-800">閉じる</button>
      </div>
      {children}
      {actions?.(id)}
    </div>
  </>;
}

export function ParameterInfo({ metric, point, report, current, recommendation, onApply, onReset, showStars = false }: InfoProps) {
  const scope = useMetricScope();
  const settings = useEvaluationSettings();
  const d = definition(metric);
  const rule = ruleFor(metric, settings);
  const evaluated = report ?? (point ? assessMetric(metric, point, classifySector(scope?.snapshot.stock.sector ?? ""), settings, scope?.snapshot.stock.market) : scope?.reports[metric]);
  const recommended = recommendation ?? (d.recommended == null ? "一律の推奨値なし" : format(d.recommended, d.unit));
  return <>
    <InfoPopover title={d.name} actions={onApply || onReset ? (popoverId) => <div className="mt-4 flex flex-wrap gap-2">
      {onApply && <button type="button" className="rounded bg-blue-700 px-3 py-2 text-xs text-white" popoverTarget={popoverId} popoverTargetAction="hide" onClick={onApply}>この値を適用</button>}
      {onReset && <button type="button" className="rounded bg-slate-800 px-3 py-2 text-xs" popoverTarget={popoverId} popoverTargetAction="hide" onClick={onReset}>推奨値に戻す</button>}
    </div> : undefined}>
      <dl className="grid gap-2 text-xs leading-relaxed">
        <div><dt className="font-semibold text-slate-400">意味</dt><dd>{d.meaning}</dd></div>
        <div><dt className="font-semibold text-slate-400">計算式</dt><dd>{d.formula}</dd></div>
        <div><dt className="font-semibold text-slate-400">推奨値</dt><dd>{recommended}。{d.why}</dd></div>
        {evaluated && <>
          <div><dt className="font-semibold text-slate-400">現在値・評価</dt><dd>{current ?? format(evaluated.value, d.unit)} · <CompactStars stars={evaluated.stars} /> · {format(evaluated.score, " / 100")} · {evaluated.label}</dd></div>
          <div><dt className="font-semibold text-slate-400">推奨値との差</dt><dd>{format(evaluated.delta, d.unit)}</dd></div>
          <div><dt className="font-semibold text-slate-400">現在の評価理由</dt><dd>{evaluated.reason}</dd></div>
          <div><dt className="font-semibold text-slate-400">プラス要因・マイナス要因</dt><dd>{evaluated.positive} {evaluated.negative}</dd></div>
          <div><dt className="font-semibold text-slate-400">データ基準日・取得元</dt><dd>{evaluated.date ?? "基準日なし"} · {evaluated.source}</dd></div>
        </>}
        <div><dt className="font-semibold text-slate-400">5段階の評価基準</dt><dd>
          {rule ? <>
            <p>{rule.direction === "target" ? `x は中心値 ${rule.target} からの絶対差` : "x は指標の現在値"}</p>
            <ul>{[5, 4, 3, 2, 1].map((stars) => <li key={stars}>★{stars} {labels[stars]} · {ruleBoundaries(rule, stars)}</li>)}</ul>
          </> : "参考指標のため評価対象外です。"}
        </dd></div>
        <div><dt className="font-semibold text-slate-400">注意事項</dt><dd>{d.caution}</dd></div>
        <div><dt className="font-semibold text-slate-400">業種による違い</dt><dd>{d.sectorNote}</dd></div>
      </dl>
    </InfoPopover>
    {showStars && evaluated && <CompactStars stars={evaluated.stars} />}
  </>;
}
