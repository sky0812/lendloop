import { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Props = {
  icon?: ReactNode;
  title: string;
  hint?: string;
  action?: ReactNode;
  className?: string;
};

export function Empty({ icon, title, hint, action, className }: Props) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-stone-300 bg-white/60 px-6 py-12 text-center",
        className,
      )}
    >
      {icon ? <div className="text-stone-400">{icon}</div> : null}
      <div>
        <div className="font-medium text-stone-800">{title}</div>
        {hint ? <div className="mt-1 text-sm text-stone-500">{hint}</div> : null}
      </div>
      {action}
    </div>
  );
}
