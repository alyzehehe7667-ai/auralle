import { PageHeader } from "@/components/ui";
import { ProfilePage } from "./Profile";

export const metadata = { title: "My Beauty Profile" };

export default function Page() {
  return (
    <>
      <PageHeader eyebrow="My Beauty Profile" title="Tell us about you" subtitle="Your skin, hair, makeup preferences and budget help Auralle personalise everything. Manage your privacy here too." illustration="profile" />
      <div className="container-page -mt-4"><ProfilePage /></div>
    </>
  );
}
