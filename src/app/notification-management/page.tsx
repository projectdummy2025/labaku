// Pengelolaan aturan notifikasi dan daftar notifikasi terpicu peristiwa.
import { ActionButton } from "@/components/ActionButton";
import { ListTable, PageHeader, Section } from "@/components/ui";
import { readStore } from "@/services/store";

// Halaman notification management.
export default async function NotificationPage() {
  const data = await readStore();
  const rows = data.notificationRules.map((rule) => ({
    id: rule.id,
    cells: [rule.event, rule.channel, rule.recipients, rule.enabled ? "Enabled" : "Disabled", <ActionButton key="a" action="toggleNotification" payload={{ ruleId: rule.id }} label="Toggle" tone="plain" />]
  }));
  const items = [...(data.notifications ?? [])].reverse();
  return (
    <div>
      <PageHeader title="Notification Management" />
      <div className="mb-4 flex gap-2">
        <ActionButton action="scanNotifications" payload={{}} label="Scan Low Stock & Due Invoices" tone="plain" />
      </div>
      <Section title="Notifications">
        <ListTable headers={["Event", "Message", "Recipients", "Read", "Created", "Action"]} rows={items.map((item) => ({
          id: item.id,
          cells: [item.event, item.message, item.recipients, item.read ? "Read" : "Unread", item.createdAt.slice(0, 19).replace("T", " "), item.read ? "-" : <ActionButton key="r" action="markNotificationRead" payload={{ notificationId: item.id }} label="Mark Read" tone="plain" />]
        }))} />
      </Section>
      <Section title="Rules">
        <ListTable headers={["Event", "Channel", "Recipients", "Enabled", "Action"]} rows={rows} />
      </Section>
    </div>
  );
}
