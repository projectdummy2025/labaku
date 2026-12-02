// Halaman login nyata: email dan kata sandi pengguna terdaftar.
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Form login dengan sesi server.
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@labaku.example");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  async function submitLogin(event: React.FormEvent) {
    event.preventDefault();
    const response = await fetch("/api/auth/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    if (!response.ok) {
      setError("Email atau kata sandi salah");
      return;
    }
    router.push("/");
    router.refresh();
  }
  return (
    <div className="mx-auto max-w-sm rounded-lg border bg-white p-6">
      <h1 className="mb-1 text-xl font-bold">Welcome Back</h1>
      <p className="mb-4 text-sm text-slate-500">Masuk dengan akun Labaku. Demo lokal: admin@labaku.example / demo1234</p>
      {error ? <p className="mb-2 text-sm text-red-600">{error}</p> : null}
      <form onSubmit={submitLogin} className="space-y-3">
        <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" type="email" required className="w-full rounded border px-2 py-2" />
        <input value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Kata sandi" type="password" required className="w-full rounded border px-2 py-2" />
        <button className="w-full rounded bg-blue-600 py-2 text-white">Masuk</button>
      </form>
    </div>
  );
}
