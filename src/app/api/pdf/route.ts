// Endpoint unduh PDF sungguhan untuk Quote dan Invoice.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { sessionCookie, sessionUser } from "@/services/auth";
import { formatRupiah, salesSummary } from "@/services/calculations";
import { buildPdf } from "@/services/pdf";
import { readStore } from "@/services/store";

// Tangani GET PDF: ?type=quote&id=... atau ?type=invoice&id=...
export async function GET(request: Request) {
  const data = await readStore();
  const cookieStore = await cookies();
  const user = sessionUser(data, cookieStore.get(sessionCookie)?.value);
  if (!user) return NextResponse.json({ ok: false, error: "Belum login" }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const kind = params.get("type") ?? "";
  const id = params.get("id") ?? "";
  if (kind === "quote") {
    const quote = data.quotes.find((item) => item.id === id);
    if (!quote) return NextResponse.json({ ok: false, error: "Quote tidak ditemukan" }, { status: 404 });
    const summary = salesSummary(quote.lines, quote.taxRatePercent);
    const lines = [
      data.company.companyName,
      "Quote " + quote.number + " | Valid Until " + quote.validUntil,
      ...quote.lines.map((line) => line.productName + " x" + line.quantity + " @ " + formatRupiah(line.unitPrice)),
      "Subtotal " + formatRupiah(summary.subtotal),
      "Tax " + quote.taxRatePercent + "% " + formatRupiah(summary.tax),
      "Total " + formatRupiah(summary.total),
      "Down Payment " + quote.downPaymentPercent + "%"
    ];
    return new NextResponse(new Uint8Array(buildPdf("Quote " + quote.number, lines)), {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": "attachment; filename=" + quote.number + ".pdf" }
    });
  }
  const invoice = data.invoices.find((item) => item.id === id);
  if (!invoice) return NextResponse.json({ ok: false, error: "Invoice tidak ditemukan" }, { status: 404 });
  const summary = salesSummary(invoice.lines, invoice.taxRatePercent);
  const lines = [
    data.company.companyName,
    "Invoice " + invoice.number + " (" + invoice.type + ") | Due " + invoice.dueDate,
    ...invoice.lines.map((line) => line.productName + " x" + line.quantity + " @ " + formatRupiah(line.unitPrice)),
    "Subtotal " + formatRupiah(summary.subtotal),
    "Tax " + invoice.taxRatePercent + "% " + formatRupiah(summary.tax),
    "Total " + formatRupiah(summary.total),
    "Bank: " + data.company.bankName + " " + data.company.bankAccount + " a.n. " + data.company.bankHolder
  ];
  return new NextResponse(new Uint8Array(buildPdf("Invoice " + invoice.number, lines)), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": "attachment; filename=" + invoice.number + ".pdf" }
  });
}
