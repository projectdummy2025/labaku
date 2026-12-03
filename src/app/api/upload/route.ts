// Endpoint upload lampiran: berkas disimpan di data/uploads, bukan di repo.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { sessionCookie, sessionUser } from "@/services/auth";
import { activeRepository, makeId, nowText, readStore } from "@/services/store";

// Tangani POST multipart: field file, entity, entityId.
export async function POST(request: Request) {
  const cookieStore = await cookies();
  const user = sessionUser(await readStore(), cookieStore.get(sessionCookie)?.value);
  if (!user) return NextResponse.json({ ok: false, error: "Belum login" }, { status: 401 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ ok: false, error: "Berkas tidak ada" }, { status: 400 });
  }
  const entity = String(form.get("entity") ?? "");
  const entityId = String(form.get("entityId") ?? "");
  const storedName = makeId("upl") + "-" + file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const uploadFolder = join(process.cwd(), "data", "uploads");
  mkdirSync(uploadFolder, { recursive: true });
  writeFileSync(join(uploadFolder, storedName), Buffer.from(await file.arrayBuffer()));
  const attachmentId = await activeRepository.transact((data) => {
    const record = {
      id: makeId("att"), entity, entityId, fileName: file.name, storedName,
      sizeBytes: file.size, uploadedBy: user.name, createdAt: nowText()
    };
    data.attachments = data.attachments ?? [];
    data.attachments.push(record);
    return record.id;
  });
  return NextResponse.json({ ok: true, attachmentId });
}
