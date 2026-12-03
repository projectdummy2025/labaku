// Endpoint login: periksa kredensial, buat sesi, pasang cookie.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { loginUser, sessionCookie } from "@/services/auth";
import { activeRepository } from "@/services/store";

// Tangani POST login dari halaman login.
export async function POST(request: Request) {
  const body = (await request.json()) as { email: string; password: string };
  const token = await activeRepository.transact((data) => loginUser(data, body.email ?? "", body.password ?? ""));
  if (!token) {
    return NextResponse.json({ ok: false, error: "Email atau kata sandi salah" }, { status: 401 });
  }
  const cookieStore = await cookies();
  cookieStore.set(sessionCookie, token, { httpOnly: true, sameSite: "lax", path: "/" });
  return NextResponse.json({ ok: true });
}
