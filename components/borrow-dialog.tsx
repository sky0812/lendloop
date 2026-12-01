"use client";

import { FormEvent, useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";

type Props = { toolId: string; onClose: () => void };

export function BorrowDialog({ toolId, onClose }: Props) {
  const create = useMutation(api.requests.create);
  const [startDate, setStart] = useState("");
  const [endDate, setEnd] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      await create({ toolId: toolId as Id<"tools">, startDate, endDate });
      onClose();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm border border-stone-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-semibold text-stone-900">Request to borrow</h3>
            <p className="text-xs text-stone-500 mt-0.5">Pick a date range.</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-stone-400 hover:text-stone-700 hover:bg-stone-100"
            aria-label="Close"
          >
            <X className="size-4" />
          </button>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <label className="text-sm">
            <div className="mb-1 text-stone-600">Start</div>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStart(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 outline-none"
            />
          </label>
          <label className="text-sm">
            <div className="mb-1 text-stone-600">End</div>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEnd(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 focus:border-amber-500 focus:ring-2 focus:ring-amber-200 outline-none"
            />
          </label>
          {err ? (
            <p className="text-xs rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2">{err}</p>
          ) : null}
          <div className="flex gap-2 justify-end pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Sending..." : "Send request"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
