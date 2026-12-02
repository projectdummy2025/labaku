// Tombol keluar: hapus sesi lalu kembali ke halaman login.
"use client";

import { useRouter } from "next/navigation";

// Render tombol logout.
export function LogoutButton() {
  const router = useRouter();
  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }
  return (
    <button onClick={handleLogout} className="text-blue-600">
      Logout
    </button>
  );
}
