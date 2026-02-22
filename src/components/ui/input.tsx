import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        className={cn(
          "flex h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-neutral-900 shadow-sm transition placeholder:text-neutral-400 focus:border-black focus:outline-none focus:ring-2 focus:ring-black/40 disabled:cursor-not-allowed disabled:bg-neutral-50",
          className,
        )}
        {...props}
      />
    );
  },
);

Input.displayName = "Input";
