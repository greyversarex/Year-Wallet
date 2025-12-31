import { useState, useEffect } from "react";
import { Wifi, WifiOff, RefreshCw } from "lucide-react";
import { syncService } from "@/lib/syncService";
import { useOnlineStatus } from "@/hooks/use-transactions";
import { Badge } from "@/components/ui/badge";

export function SyncStatus() {
  const isOnline = useOnlineStatus();
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    return syncService.subscribe(setIsSyncing);
  }, []);

  useEffect(() => {
    if (isOnline) {
      syncService.sync();
    }
  }, [isOnline]);

  if (isSyncing) {
    return (
      <Badge variant="secondary" className="gap-1 text-xs" data-testid="badge-sync-status">
        <RefreshCw className="w-3 h-3 animate-spin" />
        Синхронизация...
      </Badge>
    );
  }

  if (!isOnline) {
    return (
      <Badge variant="outline" className="gap-1 text-xs border-amber-500 text-amber-600" data-testid="badge-offline-status">
        <WifiOff className="w-3 h-3" />
        Офлайн режим
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="gap-1 text-xs border-green-500 text-green-600" data-testid="badge-online-status">
      <Wifi className="w-3 h-3" />
      Онлайн
    </Badge>
  );
}
