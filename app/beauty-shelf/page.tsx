import { PageHeader } from "@/components/ui";
import { BeautyShelf } from "./BeautyShelf";

export const metadata = { title: "Beauty Shelf" };

export default function BeautyShelfPage() {
  return (
    <>
      <PageHeader eyebrow="Beauty Shelf" title="Know what you put on your skin" subtitle="Check ingredient purposes and irritants, explore international & Pakistani products by concern and budget, and compare side by side." illustration="shelf" />
      <div className="container-page -mt-4"><BeautyShelf /></div>
    </>
  );
}
