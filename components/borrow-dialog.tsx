"use client";

import { FormEvent, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

type Props = { toolId: string; onClose: () => void };

export function BorrowDialog({ toolId, onClose }: Props) {
  const create = useMutation(api.requests.create);
  const [startDate, setStart] = useState("");
  const [endDate, setEnd] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-md shadow-lg p-5 w-full max-w-sm">
        <h3 className="font-medium mb-3">Request to borrow</h3>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label className="text-sm">
            <div className="mb-1 text-zinc-600">Start</div>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStart(e.target.value)}
              className="w-full rounded border border-zinc-300 px-2 py-1"
            />
          </label>
          <label className="text-sm">
            <div className="mb-1 text-zinc-600">End</div>
            <input
              type="date"
              required
              value={endDate}
              onChange={(e) => setEnd(e.target.value)}
              className="w-full rounded border border-zinc-300 px-2 py-1"
            />
          </label>
          {err ? <p className="text-sm text-red-600">{err}</p> : null}
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={onClose} className="text-sm px-3 py-1.5">
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="text-sm rounded-md bg-zinc-900 text-white px-3 py-1.5 disabled:bg-zinc-400"
            >
              {busy ? "Sending..." : "Send request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
