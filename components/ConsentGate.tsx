"use client";
import { useEffect, useState } from "react";
import { ShieldIcon } from "./icons";

const KEY = "auralle:processing-consent";

/** Consent screen shown before any photo or camera processing. */
export function useProcessingConsent() {
  const [consent, setConsent] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      setConsent(window.sessionStorage.getItem(KEY) === "yes");
    } catch {
      setConsent(false);
    }
  }, []);
  const give = () => {
    try {
      window.sessionStorage.setItem(KEY, "yes");
    } catch {
      /* ignore */
    }
    setConsent(true);
  };
  return { consent, give };
}

export function ConsentScreen({ onAccept, purpose }: { onAccept: () => void; purpose: string }) {
  const [checked, setChecked] = useState(false);
  return (
    <div className="card card-pad mx-auto max-w-2xl animate-fade-up">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blush text-rose"><ShieldIcon /></span>
        <div>
          <p className="eyebrow">Before we begin</p>
          <h2 className="text-2xl font-semibold">Your photo, your choice</h2>
        </div>
      </div>
      <p className="mt-5 text-sm leading-relaxed text-cocoa-soft">To {purpose}, Auralle needs to look at a photo or live camera image of your face. Here&apos;s exactly what happens:</p>
      <ul className="mt-4 space-y-3 text-sm">
        {[
          ["Processed on your device", "Face detection runs in your browser. Your photo is not uploaded to our servers."],
          ["Saved only if you choose", "A photo is stored only if you've turned on photo saving in your profile and tap “Save photo”. Scan numbers (like oiliness) can be saved without the photo."],
          ["Never used for AI training", "Your photos are never used to train any AI model."],
          ["Delete anytime", "Delete saved photos, or your whole account, from your Beauty Profile."],
          ["Estimates only", "Results are estimates, not a medical diagnosis. Lighting, camera quality and skin-tone bias can affect them."],
        ].map(([t, b]) => (
          <li key={t} className="flex gap-3 rounded-2xl bg-cream px-4 py-3">
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose" />
            <span><strong className="font-medium">{t}.</strong> <span className="text-cocoa-soft">{b}</span></span>
          </li>
        ))}
      </ul>
      <label className="mt-6 flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" className="mt-0.5 h-5 w-5 accent-[#AD456F]" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
        <span>I agree to have my photo processed in my browser for this analysis.</span>
      </label>
      <button className="btn-primary mt-6 w-full sm:w-auto" disabled={!checked} onClick={onAccept}>I agree, continue</button>
    </div>
  );
}
