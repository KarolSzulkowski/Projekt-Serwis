// Source: https://ui.shadcn.com/r/styles/new-york-v4/skeleton.json (shadcn/ui, MIT), wariant JSX.
import { cn } from "@/lib/cn";
function Skeleton({ className, ...props }) {
    return (<div data-slot="skeleton" className={cn("animate-pulse rounded-md bg-accent", className)} {...props}/>);
}
export { Skeleton };
