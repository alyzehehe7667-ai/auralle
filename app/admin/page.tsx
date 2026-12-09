import { PageHeader } from "@/components/ui";
import { AdminDashboard } from "./AdminDashboard";

export const metadata = { title: "Admin Dashboard" };

export default function AdminPage() {
  return (
    <>
      <PageHeader
        eyebrow="Administrator Workspace"
        title="Manage Auralle"
        subtitle="Oversee users, consented photo sharing, Pakistani skincare products, ingredients, editorial guides, and live analytics."
        illustration="profile"
      />
      <div className="container-page -mt-4 pb-16">
        <AdminDashboard />
      </div>
    </>
  );
}
