import type { ReactNode } from "react";
import { Badge } from "@/ui/Badge.tsx";
import { Card } from "@/ui/Card.tsx";

export function TrackerPanel({ title, badge, children }: { title: string; badge?: ReactNode; children: ReactNode }) {
  return (
    <Card as="section" className="p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="font-semibold">{title}</h2>
        {badge}
      </div>
      {children}
    </Card>
  );
}

export function CountBadge({ done, total }: { done: number; total: number }) {
  return (
    <Badge pill tone={done >= total ? "done" : "neutral"}>
      {done}/{total}
    </Badge>
  );
}
