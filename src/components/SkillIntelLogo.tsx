import { cn } from "@/lib/utils";

export interface SkillIntelLogoProps {
  /**
   * "full": Complete official logo image (Symbol + SKILLINTEL + AI-POWERED CAREER INTELLIGENCE)
   * "symbol": Compact brain/SI + star symbol only (ideal for collapsed sidebar, mobile, badges)
   * "lockup": Official symbol paired with responsive crisp brand text + optional subtitle
   */
  variant?: "full" | "symbol" | "lockup";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  subtitle?: string;
  showTagline?: boolean;
  className?: string;
}

const SYMBOL_SIZES = {
  xs: "h-7 w-7",
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-12 w-12",
  xl: "h-16 w-16",
};

const FULL_HEIGHTS = {
  xs: "h-8",
  sm: "h-10",
  md: "h-12",
  lg: "h-16",
  xl: "h-24",
};

export function SkillIntelLogo({
  variant = "full",
  size = "md",
  subtitle,
  showTagline = false,
  className,
}: SkillIntelLogoProps) {
  if (variant === "symbol") {
    return (
      <div
        className={cn(
          "inline-flex items-center justify-center rounded-xl bg-white/95 dark:bg-white/95 p-1 shadow-sm border border-border/40 shrink-0",
          SYMBOL_SIZES[size],
          className
        )}
      >
        <img
          src="/skillintel-symbol.png"
          alt="SkillIntel Symbol"
          className="h-full w-full object-contain select-none"
          draggable={false}
        />
      </div>
    );
  }

  if (variant === "lockup") {
    return (
      <div className={cn("inline-flex items-center gap-2.5 min-w-0", className)}>
        <div
          className={cn(
            "inline-flex items-center justify-center rounded-xl bg-white/95 dark:bg-white/95 p-1 shadow-sm border border-border/40 shrink-0",
            SYMBOL_SIZES[size]
          )}
        >
          <img
            src="/skillintel-symbol.png"
            alt="SkillIntel"
            className="h-full w-full object-contain select-none"
            draggable={false}
          />
        </div>
        <div className="min-w-0 leading-tight">
          <div className="font-display font-extrabold tracking-tight text-base flex items-center">
            <span className="text-[#16345c] dark:text-[#7fb8ff]">SKILL</span>
            <span className="text-[#f08b18]">INTEL</span>
          </div>
          {subtitle ? (
            <p className="text-[11px] text-muted-foreground truncate">{subtitle}</p>
          ) : showTagline ? (
            <p className="text-[9px] font-semibold tracking-wider text-muted-foreground uppercase truncate">
              AI-Powered Career Intelligence
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  // Full official logo (Symbol + SKILLINTEL + AI-POWERED CAREER INTELLIGENCE)
  return (
    <div
      className={cn(
        "inline-flex items-center justify-center rounded-xl bg-white/95 dark:bg-white/95 px-3 py-1.5 shadow-sm border border-border/40",
        className
      )}
    >
      <img
        src="/skillintel-logo-full.png"
        alt="SKILLINTEL — AI-Powered Career Intelligence"
        className={cn("w-auto object-contain select-none", FULL_HEIGHTS[size])}
        draggable={false}
      />
    </div>
  );
}
