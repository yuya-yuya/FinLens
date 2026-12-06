import { formatNewsDate, newsAsOf } from "@/lib/marketNews";
import type { EconomicEvent } from "@/types/marketNews";
import { formatMetric, MetricGrid, panelClass } from "@/components/stocks/ResearchLayout";

export default function EconomicCalendar({ events }: { events: EconomicEvent[] }) {
  return <section className={panelClass} id="calendar">
    <h2 className="text-lg font-semibold">経済イベントカレンダー</h2>
    <p className="mt-1 text-xs text-slate-400">日程・予想・反応はすべてモックです。時刻は日本時間。</p>
    <ul className="mt-3 divide-y divide-slate-800">
      {[...events].sort((a, b) => {
        const upcoming = Number(a.releaseAt < newsAsOf) - Number(b.releaseAt < newsAsOf);
        return upcoming || (a.releaseAt < newsAsOf ? b.releaseAt.localeCompare(a.releaseAt) : a.releaseAt.localeCompare(b.releaseAt));
      }).map((event) => <li key={event.id} className="py-3">
        <details>
          <summary className="cursor-pointer text-sm font-semibold">{event.name} · 重要度 {event.importance}/5</summary>
          <p className="mt-1 text-xs text-slate-400">{event.region} · {formatNewsDate(event.releaseAt)} JST</p>
          <div className="mt-2"><MetricGrid entries={[
            ["前回値", event.previous ?? "データなし"], ["市場予想", event.consensus ?? "データなし"],
            ["実績値", event.actual ?? (event.releaseAt > newsAsOf ? "発表前" : "データなし")],
            ["市場反応", event.reaction ? `${event.reaction.instrument} · 前 ${formatMetric(event.reaction.before, event.reaction.unit)} / 後 ${formatMetric(event.reaction.after, event.reaction.unit)}（${event.reaction.window}）` : "データなし"],
          ]} /></div>
        </details>
      </li>)}
    </ul>
  </section>;
}
