import { offlineStorage } from "./offlineStorage";
import { api, buildUrl } from "@shared/routes";
import { queryClient } from "./queryClient";

class SyncService {
  private isSyncing = false;
  private listeners: Set<(syncing: boolean) => void> = new Set();

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.sync());
    }
  }

  subscribe(listener: (syncing: boolean) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.isSyncing));
  }

  async sync(): Promise<void> {
    if (this.isSyncing || !navigator.onLine) return;
    
    this.isSyncing = true;
    this.notifyListeners();

    try {
      const unsyncedTransactions = await offlineStorage.getUnsyncedTransactions();
      
      for (const tx of unsyncedTransactions) {
        try {
          const res = await fetch(api.transactions.create.path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              date: tx.date,
              amount: tx.amount,
              type: tx.type,
              category: tx.category,
              isOptional: tx.isOptional,
              description: tx.description,
            }),
            credentials: 'include',
          });
          
          if (res.ok) {
            const serverTx = await res.json();
            await offlineStorage.markTransactionSynced(tx.id, serverTx.id);
          }
        } catch (error) {
          console.error('Failed to sync transaction:', error);
        }
      }

      const pendingChanges = await offlineStorage.getPendingChanges();
      
      for (const change of pendingChanges) {
        try {
          let success = false;
          
          if (change.table === 'transactions') {
            if (change.type === 'update') {
              const data = change.data as { id: number; [key: string]: unknown };
              const url = buildUrl(api.transactions.update.path, { id: data.id });
              const res = await fetch(url, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
                credentials: 'include',
              });
              success = res.ok;
            } else if (change.type === 'delete') {
              const data = change.data as { id: number };
              const url = buildUrl(api.transactions.delete.path, { id: data.id });
              const res = await fetch(url, {
                method: 'DELETE',
                credentials: 'include',
              });
              success = res.ok || res.status === 404;
            }
          } else if (change.table === 'settings') {
            if (change.type === 'update') {
              const res = await fetch(api.settings.update.path, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(change.data),
                credentials: 'include',
              });
              success = res.ok;
            }
          }
          
          if (success) {
            await offlineStorage.removePendingChange(change.id);
          }
        } catch (error) {
          console.error('Failed to process pending change:', error);
        }
      }

      try {
        const res = await fetch(api.transactions.list.path, { credentials: 'include' });
        if (res.ok) {
          const serverTransactions = api.transactions.list.responses[200].parse(await res.json());
          await offlineStorage.mergeServerTransactions(serverTransactions);
          await offlineStorage.setLastSync(Date.now());
        }
      } catch (error) {
        console.error('Failed to fetch server transactions:', error);
      }

      queryClient.invalidateQueries({ queryKey: [api.transactions.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.settings.get.path] });
      
    } finally {
      this.isSyncing = false;
      this.notifyListeners();
    }
  }

  getSyncStatus(): boolean {
    return this.isSyncing;
  }
}

export const syncService = new SyncService();
