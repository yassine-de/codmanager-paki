import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { fetchAllPages } from "@/lib/fetch-all-pages";
import { parseFailure, type FailureInfo } from "@/lib/whatsapp-failures";
import { cn } from "@/lib/utils";

interface Counts {
  id: string;
  status: string;
  total_recipients: number;
  sent_count: number;
  delivered_count: number;
  read_count: number;
  replied_count: number;
  failed_count: number;
}

type FailedRow = { error_message: string | null };
type Reason = FailureInfo & { count: number };

const failedRows = (campaignId: string) =>
  supabase
    .from("whatsapp_campaign_recipients")
    .select("error_message")
    .eq("campaign_id", campaignId)
    .eq("status", "failed")
    .order("id");

function groupReasons(rows: FailedRow[]): Reason[] {
  const groups = new Map<string, Reason>();
  for (const row of rows) {
    const info = parseFailure(row.error_message);
    // Unknown errors are told apart by their raw text, so none of them gets hidden.
    const key = info.title === "Unknown error" ? (info.details ?? info.title).slice(0, 80) : info.title;
    const group = groups.get(key);
    if (group) group.count += 1;
    else groups.set(key, { ...info, count: 1 });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count);
}

const percent = (n: number, of: number) => (of > 0 ? Math.round((n / of) * 1000) / 10 : 0);

/** One line on the campaign card: the most frequent reason among the first failures. */
export function CampaignMainReason({ campaignId }: { campaignId: string }) {
  const { data: main } = useQuery({
    queryKey: ["campaign-main-reason", campaignId],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await failedRows(campaignId).range(0, 199);
      if (error) throw error;
      return groupReasons((data ?? []) as FailedRow[])[0] ?? null;
    },
  });
  if (!main) return null;
  return (
    <p className="text-xs text-destructive mt-2 flex items-center gap-1.5">
      <AlertTriangle className="h-3 w-3 shrink-0" /> Main failure reason: {main.title}
    </p>
  );
}

export function CampaignInsights({ campaign }: { campaign: Counts }) {
  const { data: reasons = [], isLoading } = useQuery({
    queryKey: ["campaign-failure-reasons", campaign.id, campaign.failed_count],
    enabled: campaign.failed_count > 0,
    placeholderData: (previous) => previous,
    queryFn: async () =>
      groupReasons(await fetchAllPages<FailedRow>((from, to) => failedRows(campaign.id).range(from, to))),
  });

  const total = campaign.total_recipients;
  const pending = Math.max(0, total - campaign.sent_count - campaign.failed_count);
  const steps = [
    { label: "Recipients", value: total, color: "bg-foreground/60" },
    { label: "Sent", value: campaign.sent_count, color: "bg-emerald-500" },
    { label: "Delivered", value: campaign.delivered_count, color: "bg-blue-500" },
    { label: "Read", value: campaign.read_count, color: "bg-purple-500" },
    { label: "Replied", value: campaign.replied_count, color: "bg-amber-500" },
    { label: "Failed", value: campaign.failed_count, color: "bg-destructive" },
    { label: "Not sent yet", value: pending, color: "bg-muted-foreground/40" },
  ];
  const unconfirmed = Math.max(0, campaign.sent_count - campaign.delivered_count);

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-2.5">
        {steps.map((step) => (
          <div key={step.label} className="grid grid-cols-[96px_1fr_120px] items-center gap-3 text-xs">
            <span className="text-muted-foreground">{step.label}</span>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div className={cn("h-full rounded-full", step.color)} style={{ width: `${percent(step.value, total)}%` }} />
            </div>
            <span className="text-right tabular-nums">
              <span className="font-semibold">{step.value.toLocaleString()}</span>
              <span className="text-muted-foreground"> · {percent(step.value, total)}%</span>
            </span>
          </div>
        ))}
        {unconfirmed > 0 && campaign.status !== "sending" && (
          <p className="text-[11px] text-muted-foreground pt-1">
            {unconfirmed.toLocaleString()} sent with no delivery confirmation from WhatsApp.
          </p>
        )}
      </Card>

      {campaign.failed_count > 0 && (
        <Card className="p-4">
          <div className="flex items-center gap-2 text-sm font-semibold mb-3">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            Why {campaign.failed_count.toLocaleString()} messages failed
            {isLoading && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
          </div>
          <div className="space-y-3">
            {reasons.map((reason) => (
              <div key={reason.title + reason.details} className="rounded-md border border-destructive/20 bg-destructive/5 p-3 space-y-1">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm font-medium">
                    {reason.title}
                    {reason.code ? <span className="text-muted-foreground"> #{reason.code}</span> : null}
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-destructive whitespace-nowrap">
                    {reason.count.toLocaleString()} · {percent(reason.count, campaign.failed_count)}%
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{reason.explanation}</p>
                {reason.details && (
                  <p className="text-[11px] text-muted-foreground/80 font-mono break-all">{reason.details}</p>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
