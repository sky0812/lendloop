"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

const CATEGORIES = [
  "power tools",
  "garden",
  "kitchen",
  "camping",
  "automotive",
  "cleaning",
  "other",
];

export function NewToolForm() {
  const router = useRouter();
  const create = useMutation(api.tools.create);
  const [name, setName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [condition, setCondition] = useState("good");
  const [description, setDescription] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    try {
      await create({ name, category, condition, description });
      router.push("/my/listings");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="text-sm">
        <div className="mb-1 text-zinc-600">Name</div>
        <input
          required
          minLength={2}
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded border border-zinc-300 px-3 py-2"
        />
      </label>
      <label className="text-sm">
        <div className="mb-1 text-zinc-600">Category</div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full rounded border border-zinc-300 px-3 py-2 bg-white"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        <div className="mb-1 text-zinc-600">Condition</div>
        <input
          required
          maxLength={40}
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
          className="w-full rounded border border-zinc-300 px-3 py-2"
        />
      </label>
      <label className="text-sm">
        <div className="mb-1 text-zinc-600">Description</div>
        <textarea
          maxLength={500}
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded border border-zinc-300 px-3 py-2"
        />
      </label>
      {err ? <p className="text-sm text-red-600">{err}</p> : null}
      <button
        type="submit"
        disabled={busy}
        className="rounded-md bg-zinc-900 text-white px-4 py-2 text-sm disabled:bg-zinc-400"
      >
        {busy ? "Saving..." : "Create listing"}
      </button>
    </form>
  );
}
