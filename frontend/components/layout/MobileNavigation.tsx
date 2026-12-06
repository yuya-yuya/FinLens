"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { Menu, X } from "lucide-react";
import { navigation } from "@/lib/navigation";

const mainNavigation = navigation.filter(({ href }) =>
  ["/", "/stocks", "/screener/dividend", "/watchlist"].includes(href)
);

export default function MobileNavigation() {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <>
      {menuOpen && (
        <div className="fixed inset-x-0 bottom-16 z-50 max-h-[70vh] overflow-y-auto rounded-t-2xl border-t border-slate-800 bg-slate-950 p-4 shadow-2xl lg:hidden">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">メニュー</h2>
            <button
              aria-label="メニューを閉じる"
              onClick={() => setMenuOpen(false)}
            >
              <X size={22} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {navigation.map(({ label, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="flex flex-col items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 p-4 text-xs text-slate-300"
              >
                <Icon size={22} />
                {label}
              </Link>
            ))}
          </div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-50 flex h-16 items-center justify-around border-t border-slate-800 bg-slate-950 lg:hidden">
        <Suspense fallback={<MobileLinks onNavigate={closeMenu} />}>
          <ActiveMobileLinks onNavigate={closeMenu} />
        </Suspense>

        <button
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex flex-1 flex-col items-center gap-1 text-[10px] text-slate-500"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
          メニュー
        </button>
      </nav>
    </>
  );
}


function ActiveMobileLinks({ onNavigate }: { onNavigate: () => void }) {
  return <MobileLinks pathname={usePathname()} onNavigate={onNavigate} />;
}

function MobileLinks({ pathname, onNavigate }: { pathname?: string; onNavigate: () => void }) {
  return mainNavigation.map(({ label, href, icon: Icon }) => {
    const active = pathname === href || (href !== "/" && pathname?.startsWith(`${href}/`));

    return (
      <Link
        key={href}
        href={href}
        onClick={onNavigate}
        className={`flex flex-1 flex-col items-center gap-1 text-[10px] ${
          active ? "text-blue-400" : "text-slate-500"
        }`}
      >
        <Icon size={22} />
        {label}
      </Link>
    );
  });
}
