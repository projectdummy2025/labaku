// Autentikasi dan otorisasi nyata: sesi login, hash kata sandi, matriks izin.
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { AppUser, StoreData } from "@/types/models";
import { logMessage, makeId, nowText } from "./store";

// Nama cookie sesi yang dipakai halaman dan API.
export const sessionCookie = "labaku_session";

// Masa berlaku sesi: tujuh hari dalam milidetik.
const sessionLifetime = 7 * 24 * 60 * 60 * 1000;

// Hash kata sandi dengan scrypt dan garam acak.
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 32).toString("hex");
  return salt + ":" + derived;
}

// Periksa kata sandi terhadap hash tersimpan.
export function verifyPassword(password: string, stored: string | undefined): boolean {
  if (!stored) return false;
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const derived = scryptSync(password, parts[0], 32);
  const expected = Buffer.from(parts[1], "hex");
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

// Hash token sesi agar token mentah tidak tersimpan di data.
function hashToken(token: string): string {
  return scryptSync(token, "labaku-session", 32).toString("hex");
}

// Masuk: periksa email dan kata sandi, buat sesi, kembalikan token mentah.
export function loginUser(data: StoreData, email: string, password: string): string | null {
  const user = data.users.find((item) => item.email === email && item.status === "Active");
  if (!user || !verifyPassword(password, user.passwordHash)) return null;
  const token = randomBytes(32).toString("hex");
  data.sessions = data.sessions ?? [];
  data.sessions.push({
    id: makeId("ses"), userId: user.id, tokenHash: hashToken(token),
    createdAt: nowText(), expiresAt: new Date(Date.now() + sessionLifetime).toISOString()
  });
  logMessage(user.name + " successfully authenticated");
  return token;
}

// Cari pengguna dari token sesi; sesi kedaluwarsa dianggap tidak ada.
export function sessionUser(data: StoreData, token: string | undefined): AppUser | null {
  if (!token) return null;
  const tokenHash = hashToken(token);
  const session = (data.sessions ?? []).find((item) => item.tokenHash === tokenHash);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() < Date.now()) return null;
  return data.users.find((item) => item.id === session.userId && item.status === "Active") ?? null;
}

// Keluar: hapus sesi milik token ini.
export function logoutUser(data: StoreData, token: string | undefined): void {
  if (!token) return;
  const tokenHash = hashToken(token);
  data.sessions = (data.sessions ?? []).filter((item) => item.tokenHash !== tokenHash);
}

// Periksa izin pengguna pada satu modul dan satu aksi (View/Create/Edit/Delete).
export function canUser(data: StoreData, user: AppUser | null, moduleName: string, actionName: string): boolean {
  if (!user) return false;
  const group = data.userGroups.find((item) => item.id === user.groupId);
  if (!group) return false;
  const allowed = group.permissions[moduleName] ?? [];
  return allowed.includes(actionName);
}
