import React from "react";
import { cn } from "@/lib/utils";

interface SectionTitleProps {
  title: string;
  subtitle?: string;
  centered?: boolean;
  className?: string;
}

export function SectionTitle({
  title,
  subtitle,
  centered = false,
  className,
}: SectionTitleProps) {
  return (
    <div className={cn("mb-6 sm:mb-8", centered && "text-center", className)}>
      <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-normal text-[#0f172a]">
        {title}
      </h2>
      {subtitle && (
        <p
          className={cn(
            "mt-1.5 text-sm sm:text-base text-slate-600",
            centered ? "mx-auto max-w-2xl" : "max-w-2xl",
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
