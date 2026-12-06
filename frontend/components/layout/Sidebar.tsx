"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartNoAxesCombined } from "lucide-react";
import appPackage from "@/package.json";
import { navigation } from "@/lib/navigation";

export default function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-slate-800 bg-slate-950 lg:flex">
      <div className="flex items-center gap-3 border-b border-slate-800 px-6 py-6">
        <div className="rounded-xl bg-blue-600 p-2">
          <ChartNoAxesCombined size={24} />
        </div>

        <div>
          <p className="text-2xl font-bold">
            Fin<span className="text-blue-400">Lens</span>
          </p>
          <p className="text-[10px] text-slate-400">
            Financial Intelligence
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        <Suspense fallback={<SidebarLinks />}>
          <ActiveSidebarLinks />
        </Suspense>
      </nav>

      <div className="border-t border-slate-800 p-5 text-xs text-slate-500">
        FinLens v{appPackage.version}
      </div>
    </aside>
  );
}


function ActiveSidebarLinks() {
  return <SidebarLinks pathname={usePathname()} />;
}

function SidebarLinks({ pathname }: { pathname?: string }) {
  return navigation.map(({ label, href, icon: Icon }) => {
    const active = pathname === href || (href !== "/" && pathname?.startsWith(`${href}/`));

    return (
      <Link
        key={href}
        href={href}
        className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition-colors ${
          active ? "bg-blue-600/15 text-blue-400" : "text-slate-400 hover:bg-slate-900 hover:text-white"
        }`}
      >
        <Icon size={19} />
        {label}
      </Link>
    );
  });
}
