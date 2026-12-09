"use client";
import { EstimateBadge } from "@/components/ui";
import { AreaSparkChart, HorizontalBars, StatCard, type OverviewResponse } from "./AdminCharts";

export function RangeSelector({
  range,
  onChange,
}: {
  range: "7d" | "30d" | "90d";
  onChange: (r: "7d" | "30d" | "90d") => void;
}) {
  return (
    <div className="inline-flex rounded-full border border-rose-light bg-white p-1 shadow-soft">
      {(["7d", "30d", "90d"] as const).map((r) => (
        <button
          key={r}
          type="button"
          onClick={() => onChange(r)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
            range === r ? "bg-rose text-white shadow-glow" : "text-cocoa-soft hover:text-rose"
          }`}
        >
          Last {r === "7d" ? "7 days" : r === "30d" ? "30 days" : "90 days"}
        </button>
      ))}
    </div>
  );
}

export function OverviewSection({
  data,
  range,
  onRangeChange,
  onNavigate,
}: {
  data: OverviewResponse;
  range: "7d" | "30d" | "90d";
  onRangeChange: (r: "7d" | "30d" | "90d") => void;
  onNavigate: (tab: string) => void;
}) {
  const c = data.counts;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Overview</p>
          <h2 className="text-2xl font-semibold sm:text-3xl">Platform pulse</h2>
        </div>
        <RangeSelector range={range} onChange={onRangeChange} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Registered users" value={c.users} hint={`${c.new_users} new (${range})`} accent />
        <StatCard label="Active accounts" value={c.active_users} hint="Non-suspended accounts" />
        <StatCard label="Shared user photos" value={c.photos_shared} hint={`${c.photos_total} total uploaded`} />
        <StatCard label="Pakistani products" value={c.pakistani_products} hint={`+ ${c.products.toLocaleString()} global`} />
        <StatCard label="Ingredients DB" value={c.ingredients} hint={`${c.skin_tones.toLocaleString()} shades`} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Saved routines" value={c.saved_routines} hint={`${c.saved_total} total saved items`} />
        <StatCard label="Ask Auralle requests" value={c.chat_requests} hint={c.chat_avg_ms ? `Avg ${c.chat_avg_ms} ms (${range})` : `In last ${range}`} />
        <StatCard label="Completed skin scans" value={c.scans} hint="Private facial telemetry" />
        <StatCard label="Skin journal logs" value={c.journals} hint="User progress notes" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <AreaSparkChart title="New user registrations" subtitle={`Daily signups (${range})`} data={data.series.users} />
        <AreaSparkChart
          title="Ask Auralle usage"
          subtitle={`Daily requests & errors (${range})`}
          data={data.series.chats.map((x) => ({ day: x.day, count: x.count, secondary: x.errors }))}
          color="#C9648B"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <HorizontalBars
          title="Most used features"
          items={data.engagement.featureUsage.map((f) => ({ label: f.feature, count: f.count }))}
        />

        <div className="card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold">Recent website activity</h3>
            <button type="button" onClick={() => onNavigate("photos")} className="text-xs font-medium text-rose hover:underline">
              View shared photos
            </button>
          </div>
          {data.recentActivity.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-cream px-4 py-6 text-center text-sm text-cocoa-soft">No recent events recorded yet.</p>
          ) : (
            <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
              {data.recentActivity.map((act, idx) => (
                <div key={`${act.kind}-${act.created_at}-${idx}`} className="flex items-center justify-between gap-3 rounded-2xl bg-cream/80 px-4 py-2.5 text-xs">
                  <div className="min-w-0">
                    <span className="mr-2 inline-block rounded-full bg-blush px-2 py-0.5 text-[10px] font-semibold uppercase text-rose">
                      {act.kind}
                    </span>
                    <span className="font-medium text-cocoa">{act.title}</span>
                    <span className="ml-2 text-cocoa-soft">{act.detail}</span>
                  </div>
                  <span className="shrink-0 text-[11px] text-cocoa-soft">{new Date(act.created_at).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function SkinScanAnalyticsSection({
  data,
  range,
  onRangeChange,
}: {
  data: OverviewResponse;
  range: "7d" | "30d" | "90d";
  onRangeChange: (r: "7d" | "30d" | "90d") => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Skin Scan Analytics</p>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-semibold sm:text-3xl">Aggregate skin insights</h2>
            <EstimateBadge />
          </div>
        </div>
        <RangeSelector range={range} onChange={onRangeChange} />
      </div>

      <div className="rounded-3xl border border-rose-light bg-blush/50 px-5 py-4 text-xs text-cocoa">
        <strong>Privacy &amp; Clinical Notice:</strong> All AI Skin Scan outputs are visual wellness <strong>estimates, not medical diagnoses</strong>. Private facial photos are never shown here unless a user explicitly gives separate consent in the User Photos gallery.
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Total scans completed" value={data.counts.scans} hint="All-time numeric assessments" accent />
        <StatCard
          label="Top detected skin type"
          value={data.skinScan.skinTypes[0]?.label ?? "No scans yet"}
          hint={data.skinScan.skinTypes[0] ? `${data.skinScan.skinTypes[0].count} scans (${range})` : "Awaiting scans"}
        />
        <StatCard
          label="Most frequent concern"
          value={data.skinScan.topConcerns[0]?.label ?? "None yet"}
          hint={data.skinScan.topConcerns[0] ? `${data.skinScan.topConcerns[0].count} occurrences (${range})` : "Awaiting scans"}
        />
      </div>

      <AreaSparkChart title="Skin scan activity over time" subtitle={`Daily completed scans (${range})`} data={data.series.scans} />

      <div className="grid gap-6 lg:grid-cols-2">
        <HorizontalBars
          title="Skin type distribution"
          items={data.skinScan.skinTypes.map((s) => ({ label: s.label, count: s.count }))}
          emptyText="No skin scan records in this date window."
        />
        <HorizontalBars
          title="Most reported concerns"
          items={data.skinScan.topConcerns.map((s) => ({ label: s.label, count: s.count }))}
          emptyText="No concern tags recorded yet in this date window."
        />
      </div>
    </div>
  );
}

export function ChatbotAnalyticsSection({
  data,
  range,
  onRangeChange,
}: {
  data: OverviewResponse;
  range: "7d" | "30d" | "90d";
  onRangeChange: (r: "7d" | "30d" | "90d") => void;
}) {
  const errRate =
    data.counts.chat_requests > 0 ? `${Math.round((data.counts.chat_errors / data.counts.chat_requests) * 100)}%` : "0%";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Ask Auralle Analytics</p>
          <h2 className="text-2xl font-semibold sm:text-3xl">NVIDIA chatbot telemetry</h2>
        </div>
        <RangeSelector range={range} onChange={onRangeChange} />
      </div>

      <div className="rounded-3xl border border-rose-light bg-white px-5 py-4 text-xs text-cocoa-soft">
        <strong>Privacy First:</strong> Ask Auralle tracks only anonymous operational metrics (request count, topic category, status code, response latency). Private user chat messages are never logged or visible here.
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Chatbot requests" value={data.counts.chat_requests} hint={`In last ${range}`} accent />
        <StatCard label="Avg response time" value={data.counts.chat_avg_ms ? `${data.counts.chat_avg_ms} ms` : "—"} hint="End-to-end NVIDIA latency" />
        <StatCard label="API errors" value={data.counts.chat_errors} hint={`${errRate} error rate`} />
        <StatCard label="Top category" value={data.chatbot.topics[0]?.topic ?? "—"} hint={data.chatbot.topics[0] ? `${data.chatbot.topics[0].count} asks` : "No asks yet"} />
      </div>

      <AreaSparkChart
        title="Chatbot requests over time"
        subtitle={`Daily Ask Auralle volume (${range})`}
        data={data.series.chats.map((x) => ({ day: x.day, count: x.count, secondary: x.errors }))}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <HorizontalBars
          title="Common topic categories"
          items={data.chatbot.topics.map((t) => ({ label: t.topic.replace("_", " "), count: t.count, meta: `${t.avg_ms} ms avg` }))}
          emptyText="No Ask Auralle telemetry yet — send a chat message to record usage stats."
        />
        <div className="card p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold">API error breakdown</h3>
          {data.chatbot.errors.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-cream px-4 py-6 text-center text-sm text-cocoa-soft">
              Zero API errors recorded in this range.
            </p>
          ) : (
            <div className="mt-4 space-y-2">
              {data.chatbot.errors.map((e) => (
                <div key={`${e.error_code}-${e.status_code}`} className="flex items-center justify-between rounded-2xl bg-cream px-4 py-3 text-xs">
                  <span>
                    <strong className="text-rose">HTTP {e.status_code}</strong> · {e.error_code}
                  </span>
                  <span className="font-semibold text-cocoa">{e.count}x</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function WebsiteAnalyticsSection({
  data,
  range,
  onRangeChange,
}: {
  data: OverviewResponse;
  range: "7d" | "30d" | "90d";
  onRangeChange: (r: "7d" | "30d" | "90d") => void;
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Website Analytics</p>
          <h2 className="text-2xl font-semibold sm:text-3xl">Growth &amp; engagement</h2>
        </div>
        <RangeSelector range={range} onChange={onRangeChange} />
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Total users" value={data.counts.users} hint={`${data.counts.new_users} new (${range})`} accent />
        <StatCard label="Routine check-ins" value={data.engagement.routineChecks.count} hint={`${data.engagement.routineChecks.am_count} AM · ${data.engagement.routineChecks.pm_count} PM`} />
        <StatCard label="Saved routines" value={data.counts.saved_routines} hint={`${data.counts.saved_total} total saved`} />
        <StatCard label="AI chat asks" value={data.counts.chat_requests} hint={`Last ${range}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <AreaSparkChart title="Registrations over time" subtitle={`Daily new accounts (${range})`} data={data.series.users} />
        <AreaSparkChart title="Skin scans over time" subtitle={`Daily scans (${range})`} data={data.series.scans} color="#C9648B" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <HorizontalBars
          title="Most popular saved products & items"
          items={data.engagement.popularSaved.map((p) => ({ label: p.label, count: p.count, meta: p.kind }))}
          emptyText="No saved products or looks yet."
        />
        <HorizontalBars
          title="Feature adoption"
          items={data.engagement.featureUsage.map((f) => ({ label: f.feature, count: f.count }))}
        />
      </div>
    </div>
  );
}
