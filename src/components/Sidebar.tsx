// Sidebar navigasi mengikuti struktur menu dokumen reverse engineering.
import Link from "next/link";

// Satu kelompok menu sidebar.
interface MenuGroup {
  title: string;
  items: { label: string; href: string }[];
}

// Seluruh struktur menu aplikasi.
const menuGroups: MenuGroup[] = [
  { title: "", items: [{ label: "Dashboard", href: "/" }] },
  { title: "Resources", items: [
    { label: "Materials", href: "/materials" },
    { label: "Vendors", href: "/vendors" },
    { label: "Customers", href: "/customers" },
    { label: "Material Requests", href: "/material-requests" },
    { label: "Warehouses", href: "/warehouses" },
    { label: "Reject Records", href: "/rejects" }
  ]},
  { title: "Manufacturing", items: [
    { label: "Bill of Materials", href: "/bill-of-materials" },
    { label: "Routing", href: "/routing" },
    { label: "Work Orders", href: "/work-orders" }
  ]},
  { title: "Product", items: [
    { label: "Product Catalog", href: "/products" },
    { label: "Custom Products Request", href: "/custom-products-request" }
  ]},
  { title: "Sales", items: [
    { label: "Request for Quotes", href: "/rfq" },
    { label: "Quotes", href: "/quotes" },
    { label: "Orders", href: "/orders" },
    { label: "Invoices", href: "/invoices" }
  ]},
  { title: "Procurement", items: [{ label: "Purchase Orders", href: "/purchase-orders" }] },
  { title: "Analytics", items: [
    { label: "Financial Report", href: "/reports/financial" },
    { label: "Inventory Report", href: "/reports/inventory" },
    { label: "Sales Funnel Report", href: "/reports/sales" },
    { label: "Work Order Monitoring", href: "/reports/work-order" },
    { label: "Procurement & AP Report", href: "/reports/procurement-ap" }
  ]},
  { title: "Administration", items: [
    { label: "User Management", href: "/user-management/user-groups" },
    { label: "Notification Management", href: "/notification-management" },
    { label: "FX Management", href: "/fx-management/currencies" },
    { label: "Company Settings", href: "/company-settings" }
  ]},
  { title: "Help", items: [
    { label: "User Guide", href: "/help/user-guide" },
    { label: "Order Simulation", href: "/order-simulation" }
  ]}
];

// Tampilkan sidebar kiri aplikasi.
export function Sidebar() {
  return (
    <aside className="w-64 shrink-0 bg-slate-900 text-slate-100 min-h-screen p-4">
      <div className="text-xl font-bold mb-1">Labaku</div>
      <div className="text-xs text-slate-400 mb-4">Manufacturing Clone</div>
      <nav className="space-y-4">
        {menuGroups.map((group) => (
          <div key={group.title || "main"}>
            {group.title ? <div className="text-xs uppercase text-slate-400 mb-1">{group.title}</div> : null}
            <ul className="space-y-1">
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="block rounded px-2 py-1 text-sm hover:bg-slate-700">{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
