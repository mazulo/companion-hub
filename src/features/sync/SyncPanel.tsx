import type { ReactNode } from "react";
import { Card } from "@/ui/Card.tsx";

export function SyncPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card as="section" className="p-4">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-400">{title}</h3>
      {children}
    </Card>
  );
}
