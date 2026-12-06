import type { ReactNode } from "react";
import Sidebar from "./Sidebar";
import MobileNavigation from "./MobileNavigation";
import Header from "@/components/Header";

type AppShellProps = {
  children: ReactNode;
};

export default function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Sidebar />

      <div className="min-w-0 pb-20 lg:ml-60 lg:pb-0">
        <Header />
        {children}
      </div>

      <MobileNavigation />
    </div>
  );
}
