import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { type InsertSettings, type Settings } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { offlineStorage } from "@/lib/offlineStorage";
import { useOnlineStatus } from "@/hooks/use-transactions";

export function useSettings() {
  const isOnline = useOnlineStatus();

  return useQuery({
    queryKey: [api.settings.get.path],
    queryFn: async () => {
      try {
        if (isOnline) {
          const res = await fetch(api.settings.get.path, { credentials: "include" });
          if (res.ok) {
            const data = api.settings.get.responses[200].parse(await res.json());
            await offlineStorage.saveSettings(data);
            return data;
          }
        }
      } catch (error) {
        console.log('Falling back to offline settings:', error);
      }
      
      const localSettings = await offlineStorage.getSettings();
      return localSettings || { id: 1, initialBalance: 0 };
    },
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const isOnline = useOnlineStatus();

  return useMutation({
    mutationFn: async (data: InsertSettings) => {
      const settings: Settings = { id: 1, initialBalance: data.initialBalance ?? 0 };
      await offlineStorage.saveSettings(settings);
      
      if (isOnline) {
        try {
          const res = await fetch(api.settings.update.path, {
            method: api.settings.update.method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
            credentials: "include",
          });

          if (res.ok) {
            const serverSettings = api.settings.update.responses[200].parse(await res.json());
            await offlineStorage.saveSettings(serverSettings);
            return serverSettings;
          }
        } catch (error) {
          await offlineStorage.addPendingChange({
            type: 'update',
            table: 'settings',
            data,
          });
        }
      } else {
        await offlineStorage.addPendingChange({
          type: 'update',
          table: 'settings',
          data,
        });
      }
      
      return settings;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.settings.get.path] });
      toast({ 
        title: "Сохранено", 
        description: isOnline ? "Настройки обновлены" : "Сохранено локально" 
      });
    },
  });
}
