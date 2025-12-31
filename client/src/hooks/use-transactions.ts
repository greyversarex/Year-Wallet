import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertTransaction, type Transaction } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { offlineStorage } from "@/lib/offlineStorage";
import { useState, useEffect } from "react";

function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function useTransactions() {
  const isOnline = useOnlineStatus();

  return useQuery({
    queryKey: [api.transactions.list.path],
    queryFn: async () => {
      try {
        if (isOnline) {
          const res = await fetch(api.transactions.list.path, { credentials: "include" });
          if (res.ok) {
            const data = api.transactions.list.responses[200].parse(await res.json());
            await offlineStorage.mergeServerTransactions(data);
            await offlineStorage.setLastSync(Date.now());
            return data;
          }
        }
      } catch (error) {
        console.log('Falling back to offline storage:', error);
      }
      
      return await offlineStorage.getAllTransactions();
    },
  });
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const isOnline = useOnlineStatus();

  return useMutation({
    mutationFn: async (data: InsertTransaction) => {
      const localTransaction = await offlineStorage.addTransaction(data);
      
      if (isOnline) {
        try {
          const res = await fetch(api.transactions.create.path, {
            method: api.transactions.create.method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
            credentials: "include",
          });
          
          if (res.ok) {
            const serverTransaction = api.transactions.create.responses[201].parse(await res.json());
            await offlineStorage.markTransactionSynced(localTransaction.id, serverTransaction.id);
            return serverTransaction;
          }
        } catch (error) {
          console.log('Transaction saved locally, will sync later');
        }
      }
      
      return localTransaction;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.transactions.list.path] });
      toast({ 
        title: "Добавлено", 
        description: isOnline ? "Транзакция сохранена" : "Сохранено локально, синхронизируется при подключении" 
      });
    },
    onError: (error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const isOnline = useOnlineStatus();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & Partial<InsertTransaction>) => {
      const localUpdated = await offlineStorage.updateTransaction(id, updates);
      
      if (isOnline) {
        try {
          const url = buildUrl(api.transactions.update.path, { id });
          const res = await fetch(url, {
            method: api.transactions.update.method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(updates),
            credentials: "include",
          });

          if (res.ok) {
            return api.transactions.update.responses[200].parse(await res.json());
          }
        } catch (error) {
          await offlineStorage.addPendingChange({
            type: 'update',
            table: 'transactions',
            data: { id, ...updates },
          });
        }
      } else {
        await offlineStorage.addPendingChange({
          type: 'update',
          table: 'transactions',
          data: { id, ...updates },
        });
      }
      
      return localUpdated;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.transactions.list.path] });
      toast({ 
        title: "Обновлено", 
        description: isOnline ? "Транзакция обновлена" : "Обновлено локально" 
      });
    },
    onError: (error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const isOnline = useOnlineStatus();

  return useMutation({
    mutationFn: async (id: number) => {
      await offlineStorage.deleteTransaction(id);
      
      if (isOnline) {
        try {
          const url = buildUrl(api.transactions.delete.path, { id });
          const res = await fetch(url, { 
            method: api.transactions.delete.method, 
            credentials: "include" 
          });
          
          if (!res.ok && res.status !== 404) {
            await offlineStorage.addPendingChange({
              type: 'delete',
              table: 'transactions',
              data: { id },
            });
          }
        } catch (error) {
          await offlineStorage.addPendingChange({
            type: 'delete',
            table: 'transactions',
            data: { id },
          });
        }
      } else {
        await offlineStorage.addPendingChange({
          type: 'delete',
          table: 'transactions',
          data: { id },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.transactions.list.path] });
      toast({ 
        title: "Удалено", 
        description: isOnline ? "Транзакция удалена" : "Удалено локально" 
      });
    },
    onError: (error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });
}

export { useOnlineStatus };
