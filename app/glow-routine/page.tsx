import { PageHeader } from "@/components/ui";
import { GlowRoutine } from "./GlowRoutine";

export const metadata = { title: "Glow Routine" };

export default function GlowRoutinePage() {
  return (
    <>
      <PageHeader eyebrow="Glow Routine" title="A routine made for your skin" subtitle="Morning and night steps built for your skin type and concerns, with a daily checklist, weather tips and a product conflict checker." illustration="routine" />
      <div className="container-page -mt-4"><GlowRoutine /></div>
    </>
  );
}
