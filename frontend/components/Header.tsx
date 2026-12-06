
import { ChartNoAxesCombined, Sparkles } from "lucide-react";

export default function Header() {
  return (
    <header className="border-b border-slate-800 bg-slate-950">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-600 p-2.5">
            <ChartNoAxesCombined
              size={26}
              className="text-white"
            />
          </div>

          <div>
            <p className="text-2xl font-bold tracking-tight text-white">
              Fin<span className="text-blue-400">Lens</span>
            </p>
            <p className="text-xs text-slate-400">
              AI Financial Intelligence
            </p>
          </div>
        </div>

        <div className="hidden items-center gap-2 rounded-full sm:flex border border-blue-500/20 bg-blue-500/10 px-4 py-2 text-sm text-blue-400">
          <Sparkles size={16} />
          Powered by Amazon Bedrock
        </div>
      </div>
    </header>
  );
}
