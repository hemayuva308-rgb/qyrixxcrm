import { Flame, Sun, Snowflake } from "lucide-react";
import type { Priority } from "@prisma/client";

const META: Record<Priority, { label: string; icon: React.ElementType }> = {
  HOT: { label: "Hot", icon: Flame },
  WARM: { label: "Warm", icon: Sun },
  COLD: { label: "Cold", icon: Snowflake },
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  const { label, icon: Icon } = META[priority];
  return (
    <span className="badge bg-white text-charcoal border-grey-300">
      <Icon size={12} aria-hidden />
      {label}
    </span>
  );
}
