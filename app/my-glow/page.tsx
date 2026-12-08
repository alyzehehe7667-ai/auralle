import { PageHeader } from "@/components/ui";
import { MyGlow } from "./MyGlow";

export const metadata = { title: "My Glow" };

export default function MyGlowPage() {
  return (
    <>
      <PageHeader eyebrow="My Glow" title="Your glow journey" subtitle="Progress, journal, before & after photos, saved routines, products and looks — all in one place." illustration="glow" />
      <div className="container-page -mt-4"><MyGlow /></div>
    </>
  );
}
