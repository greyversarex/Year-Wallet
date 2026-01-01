import { HardDrive } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function SyncStatus() {
  return (
    <Badge variant="outline" className="gap-1 text-xs" data-testid="badge-storage-status">
      <HardDrive className="w-3 h-3" />
      Локальное хранилище
    </Badge>
  );
}
