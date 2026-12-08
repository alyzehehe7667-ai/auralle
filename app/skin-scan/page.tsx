import { PageHeader } from "@/components/ui";
import { ScanFlow } from "./ScanFlow";

export const metadata = { title: "Skin Scan" };

export default function SkinScanPage() {
  return (
    <>
      <PageHeader eyebrow="Skin Scan" title="Let's get to know your skin" subtitle="Face mapping, skin type, oil and dryness levels, and a personal concern report, from one selfie and six questions." illustration="scan" />
      <div className="container-page -mt-4"><ScanFlow /></div>
    </>
  );
}
