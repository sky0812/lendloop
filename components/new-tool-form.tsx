"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";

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

  const input =
    "w-full rounded-lg border border-stone-300 px-3 py-2 bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-200 outline-none";

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="text-sm">
        <div className="mb-1 text-stone-700 font-medium">Name</div>
        <input
          required
          minLength={2}
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. DeWalt 20V impact driver"
          className={input}
        />
      </label>
      <label className="text-sm">
        <div className="mb-1 text-stone-700 font-medium">Category</div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={input}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        <div className="mb-1 text-stone-700 font-medium">Condition</div>
        <input
          required
          maxLength={40}
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
          placeholder="e.g. good, excellent, fair"
          className={input}
        />
      </label>
      <label className="text-sm">
        <div className="mb-1 text-stone-700 font-medium">Description</div>
        <textarea
          maxLength={500}
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Anything a borrower should know. Accessories, quirks, battery life."
          className={input}
        />
      </label>
      {err ? (
        <p className="text-xs rounded-md bg-red-50 border border-red-200 text-red-700 px-3 py-2">{err}</p>
      ) : null}
      <div className="flex gap-2 justify-end">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving..." : "Create listing"}
        </Button>
      </div>
    </form>
  );
}
