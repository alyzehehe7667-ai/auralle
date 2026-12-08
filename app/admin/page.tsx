import { PageHeader } from "@/components/ui";
import { AdminDashboard } from "./AdminDashboard";

export const metadata = { title: "Admin Profile" };

export default function AdminPage() {
  return (
    <>
      <PageHeader
        eyebrow="Admin Profile"
        title="Manage Auralle"
        subtitle="Monitor real datasets, manage Pakistani beauty products, and oversee user accounts & roles."
        illustration="profile"
      />
      <div className="container-page -mt-4"><AdminDashboard /></div>
    </>
  );
}
