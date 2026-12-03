// Endpoint logout: hapus sesi dan cookie.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { logoutUser, sessionCookie } from "@/services/auth";
import { activeRepository } from "@/services/store";

// Tangani POST logout.
export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookie)?.value;
  await activeRepository.transact((data) => logoutUser(data, token));
  cookieStore.delete(sessionCookie);
  return NextResponse.json({ ok: true });
}
