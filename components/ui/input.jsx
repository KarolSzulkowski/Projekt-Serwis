// Source: https://ui.shadcn.com/r/styles/new-york-v4/input.json (shadcn/ui, MIT), wariant JSX.
import * as React from "react";
import { cn } from "@/lib/cn";
function Input({ className, type, ...props }) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn("pit-input", className)}
      {...props}
    />
  );
}
export { Input };
