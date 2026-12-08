import { Suspense } from "react";
import { PageHeader } from "@/components/ui";
import { ColorStudio } from "./ColorStudio";

export const metadata = { title: "Color Studio" };

export default function ColorStudioPage() {
  return (
    <>
      <PageHeader eyebrow="Color Studio" title="Colours that make you glow" subtitle="Your skin tone, undertone and seasonal palette, plus international makeup, a foundation finder and a live lipstick & blush try-on." illustration="color" />
      <div className="container-page -mt-4">
        <Suspense fallback={<div className="skeleton h-72" />}><ColorStudio /></Suspense>
      </div>
    </>
  );
}
