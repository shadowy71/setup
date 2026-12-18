import { cn } from "@/components/public-landing/cn";
import { BrandMark as CampusBrandMark } from "@/components/brand/Brand";

export function Wordmark({ className, priority = false }) {
  return <span className={cn("inline-flex items-center gap-2.5", className)}>
      <CampusBrandMark size="sm" priority={priority} />
      <span className="text-[15px] font-semibold tracking-[-0.02em]">
        Campus<span className="landing-wordmark-accent">+</span>
      </span>
    </span>;
}
