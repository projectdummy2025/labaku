// Tab sederhana berbasis query string untuk halaman detail.
import Link from "next/link";
import type { ReactNode } from "react";

// Satu tab detail.
export interface TabItem {
  key: string;
  label: string;
  content: ReactNode;
}

// Tampilkan tab dan konten tab aktif.
export function Tabs({ tabs, activeKey, basePath }: { tabs: TabItem[]; activeKey: string; basePath: string }) {
  const active = tabs.find((tab) => tab.key === activeKey) ?? tabs[0];
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2 border-b">
        {tabs.map((tab) => (
          <Link key={tab.key} href={basePath + "?tab=" + tab.key} className={"px-3 py-2 text-sm " + (tab.key === active.key ? "border-b-2 border-blue-600 font-semibold" : "text-slate-500")}>
            {tab.label}
          </Link>
        ))}
      </div>
      {active.content}
    </div>
  );
}
