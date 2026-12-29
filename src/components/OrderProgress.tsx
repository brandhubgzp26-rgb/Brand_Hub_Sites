"use client";

import { Check, Circle, X } from "lucide-react";
import { ORDER_STEPS, ORDER_STATUS_LABELS } from "@/lib/orders";

type History = { status: string; note?: string; createdAt: string };

export default function OrderProgress({
  status,
  history = [],
}: {
  status: string;
  history?: History[];
}) {
  if (status === "cancelled") {
    const cancellationEvent = [...history].reverse().find((event) => event.status === "cancelled");
    return <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-red-700"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-100"><X size={18} /></span><div><p className="font-bold">Order cancelled</p><p className="text-xs">This order will not move further in the delivery process.</p>{cancellationEvent?.note && <p className="mt-2 text-sm font-semibold">{cancellationEvent.note}</p>}</div></div>;
  }

  const currentIndex = ORDER_STEPS.findIndex((step) => step.status === status);
  const historyByStatus = new Map(history.map((event) => [event.status, event]));

  return (
    <ol className="space-y-0">
      {ORDER_STEPS.map((step, index) => {
        const complete = currentIndex >= index;
        const current = currentIndex === index;
        const event = historyByStatus.get(step.status);
        return (
          <li key={step.status} className="relative flex gap-4 pb-6 last:pb-0">
            {index < ORDER_STEPS.length - 1 && <span className={`absolute left-[15px] top-8 h-[calc(100%-12px)] w-0.5 ${currentIndex > index ? "bg-emerald-400" : "bg-slate-200"}`} />}
            <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${complete ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-200 bg-white text-slate-300"} ${current ? "ring-4 ring-emerald-100" : ""}`}>
              {complete ? <Check size={16} strokeWidth={3} /> : <Circle size={11} />}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className={`text-sm font-bold ${current ? "text-primary" : complete ? "text-slate-800" : "text-slate-400"}`}>{step.label} <span className="font-medium">· {step.detail}</span></h3>
                {event && <time className="text-xs text-slate-400">{new Date(event.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>}
              </div>
              {event?.note && step.status !== "new" && <p className="mt-1 text-xs italic text-slate-500">{event.note}</p>}
              {current && <span className="mt-2 inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">Current status</span>}
            </div>
          </li>
        );
      })}
      {status && !ORDER_STATUS_LABELS[status as keyof typeof ORDER_STATUS_LABELS] && <li className="text-sm text-slate-500">Status: {status}</li>}
    </ol>
  );
}
