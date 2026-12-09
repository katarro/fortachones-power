import type { ReactNode } from "react";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";

export function AuthCard({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card variant="stamped">
      <CardHeader>
        <h1 className="text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-fg">{description}</p>}
      </CardHeader>
      <CardBody>{children}</CardBody>
    </Card>
  );
}
