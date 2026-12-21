import { cn } from "@/lib/utils";

type Tone = "navy" | "lime" | "neutral" | "warn" | "danger";

const TONE_CLASSES: Record<Tone, string> = {
  navy: "bg-navy text-mist",
  lime: "bg-lime text-navy",
  neutral: "bg-navy/10 text-navy",
  warn: "bg-amber-100 text-amber-900 border border-amber-200",
  danger: "bg-red-100 text-red-900 border border-red-200",
};

export function StatusBadge({
  label,
  tone = "neutral",
  className,
}: {
  label: string;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        TONE_CLASSES[tone],
        className,
      )}
    >
      {label}
    </span>
  );
}

export function orderStatusTone(status: string): Tone {
  switch (status) {
    case "OPEN":
    case "READY":
    case "COMPLETED":
      return "lime";
    case "IN_PRODUCTION":
    case "QUALITY_CHECK":
      return "navy";
    case "CANCELLED":
      return "danger";
    default:
      return "neutral";
  }
}

export function stageStatusTone(status: string): Tone {
  switch (status) {
    case "COMPLETED":
      return "lime";
    case "IN_PROGRESS":
      return "navy";
    case "SKIPPED":
      return "warn";
    default:
      return "neutral";
  }
}

export function reviewStatusTone(status: string): Tone {
  switch (status) {
    case "APPROVED":
    case "ATTENDED":
      return "lime";
    case "PENDING":
      return "warn";
    case "REJECTED":
    case "CANCELLED":
      return "danger";
    default:
      return "neutral";
  }
}
