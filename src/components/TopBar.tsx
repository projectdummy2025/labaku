// Top bar: notifikasi nyata dari store dan menu user yang login.
import { cookies } from "next/headers";
import Link from "next/link";
import { sessionCookie, sessionUser } from "@/services/auth";
import { readStore } from "@/services/store";
import { LogoutButton } from "./LogoutButton";

// Tampilkan bilah atas aplikasi dengan jumlah notifikasi belum dibaca.
export async function TopBar() {
  const data = await readStore();
  const cookieStore = await cookies();
  const user = sessionUser(data, cookieStore.get(sessionCookie)?.value);
  const unread = (data.notifications ?? []).filter((item) => !item.read).length;
  const group = user ? data.userGroups.find((item) => item.id === user.groupId) : undefined;
  return (
    <header className="flex items-center justify-between border-b bg-white px-6 py-3">
      <div className="text-sm text-slate-500">Labaku Manufacturing</div>
      <div className="flex items-center gap-4 text-sm">
        <Link href="/notification-management" className="relative">
          Notifications{" "}
          {unread > 0 ? <span className="rounded-full bg-red-500 px-1 text-xs text-white">{unread}</span> : null}
        </Link>
        <span>{user ? user.name + " (" + (group?.name ?? "-") + ")" : "Tamu"}</span>
        <LogoutButton />
      </div>
    </header>
  );
}
