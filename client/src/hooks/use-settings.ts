import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { type InsertSettings, type Settings } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { offlineStorage } from "@/lib/offlineStorage";

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const localSettings = await offlineStorage.getSettings();
      return localSettings || { id: 1, initialBalance: 0 };
    },
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertSettings) => {
      const settings: Settings = { id: 1, initialBalance: data.initialBalance ?? 0 };
      await offlineStorage.saveSettings(settings);
      return settings;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      toast({ title: "Сохранено", description: "Настройки обновлены" });
    },
  });
}
