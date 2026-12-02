import { forwardRef, ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
};

const base =
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-amber-600";

const variants: Record<Variant, string> = {
  primary: "bg-stone-900 text-white hover:bg-stone-700 hover:shadow-md shadow-sm",
  secondary: "bg-white text-stone-900 border border-stone-200 hover:bg-stone-100 hover:border-stone-300 shadow-sm",
  ghost: "text-stone-700 hover:bg-stone-100 hover:text-stone-900",
  danger: "text-red-700 hover:bg-red-50 hover:text-red-800",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "primary", size = "md", className, ...rest },
  ref,
) {
  return <button ref={ref} className={cn(base, variants[variant], sizes[size], className)} {...rest} />;
});
