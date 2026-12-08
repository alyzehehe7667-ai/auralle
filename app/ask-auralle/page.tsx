import { Chat } from "./Chat";
import { CutePageSticker, FloatingAuraDecor } from "@/components/CuteGraphics";

export const metadata = { title: "Ask Auralle" };

export default function AskAuralle() {
  return (
    <div className="bg-aura relative overflow-hidden">
      <FloatingAuraDecor />
      <div className="container-page relative z-10 grid gap-8 py-8 lg:grid-cols-[0.75fr_1.25fr] lg:py-12">
        <div className="hidden lg:block">
          <div className="mb-4"><CutePageSticker kind="ask" /></div>
          <p className="eyebrow">Ask Auralle</p>
          <h1 className="mt-3 text-5xl font-semibold leading-tight">Your beauty questions, answered</h1>
          <p className="mt-4 text-cocoa-soft">Ingredients, routines, makeup techniques and how to choose products.</p>
          <ul className="mt-8 space-y-3 text-sm text-cocoa-soft">
            <li className="rounded-2xl bg-white/80 p-4 shadow-soft">✦ Auralle gives general guidance and can&apos;t diagnose or prescribe.</li>
            <li className="rounded-2xl bg-white/80 p-4 shadow-soft">✦ For painful, spreading or persistent problems, see a dermatologist.</li>
            <li className="rounded-2xl bg-white/80 p-4 shadow-soft">✦ AI can make mistakes, so double-check important details.</li>
          </ul>
        </div>
        <div>
          <h1 className="mb-4 text-3xl font-semibold lg:hidden">Ask Auralle</h1>
          <Chat />
          <p className="mt-3 text-center text-xs text-cocoa-soft lg:hidden">General guidance only, not a diagnosis. See a dermatologist for serious concerns.</p>
        </div>
      </div>
    </div>
  );
}
