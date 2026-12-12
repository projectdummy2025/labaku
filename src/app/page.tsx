// Dashboard: sapaan, kartu ringkasan, dan Need To Do.
import Link from "next/link";
import { SummaryCard } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman dashboard utama.
export default async function DashboardPage() {
  const data = await readStore();
  const needTodo = data.invoices.filter((item) => item.paymentStatus === "Waiting for Payment").length
    + data.materialRequests.filter((item) => item.status === "New Request").length
    + data.requestsForQuote.filter((item) => item.submissionStatus === "Submitted").length;
  const cards = [
    { label: "Products", count: data.products.length, href: "/products" },
    { label: "RFQs", count: data.requestsForQuote.length, href: "/rfq" },
    { label: "Quotes", count: data.quotes.length, href: "/quotes" },
    { label: "Orders", count: data.orders.length, href: "/orders" },
    { label: "Invoices", count: data.invoices.length, href: "/invoices" }
  ];
  return (
    <div>
      <h1 className="text-2xl font-bold">Welcome, Admin Demo</h1>
      <p className="mb-4 text-sm text-slate-500">{new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} — Ready to grow your business?</p>
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-5">
        {cards.map((card) => <SummaryCard key={card.label} label={card.label} count={card.count} href={card.href} />)}
      </div>
      <section className="rounded-lg border bg-white p-4">
        <h2 className="mb-2 font-semibold">Need To Do ({needTodo})</h2>
        {needTodo === 0 ? <p className="text-sm text-slate-500">You are all caught up — no actions needed right now.</p> : (
          <ul className="list-disc pl-5 text-sm">
            <li><Link href="/invoices" className="text-blue-600">Invoice menunggu pembayaran</Link></li>
            <li><Link href="/material-requests" className="text-blue-600">Material request pending</Link></li>
            <li><Link href="/rfq" className="text-blue-600">RFQ menunggu persetujuan</Link></li>
          </ul>
        )}
      </section>
    </div>
  );
}
