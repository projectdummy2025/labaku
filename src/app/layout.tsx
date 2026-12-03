// Layout global: sidebar, top bar, dan area konten. Wajib login.
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { sessionCookie, sessionUser } from "@/services/auth";
import { readStore } from "@/services/store";
import "./globals.css";

// Metadata aplikasi.
export const metadata = { title: "Labaku Manufacturing", description: "Aplikasi MRP manufaktur kitchenware" };

// Kerangka halaman utama; pengguna belum login diarahkan ke halaman login.
export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const user = sessionUser(await readStore(), cookieStore.get(sessionCookie)?.value);
  if (!user) {
    return (
      <html lang="id">
        <body className="bg-slate-100 text-slate-900">
          <main className="flex min-h-screen items-center justify-center p-6">{children}</main>
        </body>
      </html>
    );
  }
  return (
    <html lang="id">
      <body className="bg-slate-100 text-slate-900">
        <div className="flex">
          <Sidebar />
          <div className="flex-1">
            <TopBar />
            <main className="p-6">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
