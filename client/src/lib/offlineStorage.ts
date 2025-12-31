import { type Transaction, type Settings, type InsertTransaction } from "@shared/schema";

const DB_NAME = 'MoyGodDB';
const DB_VERSION = 2;

export interface LocalTransaction extends Omit<Transaction, 'id'> {
  id: number;
  localId?: string;
  synced: boolean;
  serverId?: number;
}

interface PendingChange {
  id: string;
  type: 'create' | 'update' | 'delete';
  table: 'transactions' | 'settings';
  data: unknown;
  localId?: string;
  timestamp: number;
}

class OfflineStorage {
  private db: IDBDatabase | null = null;
  private initPromise: Promise<void> | null = null;

  async init(): Promise<void> {
    if (this.db) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        if (db.objectStoreNames.contains('transactions')) {
          db.deleteObjectStore('transactions');
        }
        const txStore = db.createObjectStore('transactions', { keyPath: 'id', autoIncrement: true });
        txStore.createIndex('date', 'date', { unique: false });
        txStore.createIndex('synced', 'synced', { unique: false });
        txStore.createIndex('localId', 'localId', { unique: false });
        
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
        
        if (db.objectStoreNames.contains('pendingChanges')) {
          db.deleteObjectStore('pendingChanges');
        }
        const pendingStore = db.createObjectStore('pendingChanges', { keyPath: 'id' });
        pendingStore.createIndex('timestamp', 'timestamp', { unique: false });

        if (!db.objectStoreNames.contains('syncMeta')) {
          db.createObjectStore('syncMeta', { keyPath: 'key' });
        }
      };
    });

    return this.initPromise;
  }

  private async getStore(storeName: string, mode: IDBTransactionMode = 'readonly'): Promise<IDBObjectStore> {
    await this.init();
    const tx = this.db!.transaction(storeName, mode);
    return tx.objectStore(storeName);
  }

  async getAllTransactions(): Promise<Transaction[]> {
    const store = await this.getStore('transactions');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        const transactions = request.result.map((t: LocalTransaction) => ({
          id: t.serverId || t.id,
          date: new Date(t.date),
          amount: t.amount,
          type: t.type,
          category: t.category,
          isOptional: t.isOptional,
          description: t.description,
        }));
        resolve(transactions as Transaction[]);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async mergeServerTransactions(serverTransactions: Transaction[]): Promise<void> {
    await this.init();
    const tx = this.db!.transaction('transactions', 'readwrite');
    const store = tx.objectStore('transactions');
    
    const unsyncedTransactions: LocalTransaction[] = await new Promise((resolve, reject) => {
      const index = store.index('synced');
      const request = index.getAll(IDBKeyRange.only(false));
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });

    const syncedIndex = store.index('synced');
    const syncedRequest = syncedIndex.getAllKeys(IDBKeyRange.only(true));
    
    await new Promise<void>((resolve, reject) => {
      syncedRequest.onsuccess = async () => {
        const syncedKeys = syncedRequest.result;
        for (const key of syncedKeys) {
          store.delete(key);
        }
        
        for (const t of serverTransactions) {
          store.put({
            id: t.id,
            serverId: t.id,
            date: t.date instanceof Date ? t.date.toISOString() : t.date,
            amount: t.amount,
            type: t.type,
            category: t.category,
            isOptional: t.isOptional,
            description: t.description,
            synced: true,
          });
        }
        
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      };
      syncedRequest.onerror = () => reject(syncedRequest.error);
    });
  }

  async addTransaction(data: InsertTransaction): Promise<Transaction> {
    const store = await this.getStore('transactions', 'readwrite');
    const localId = `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const localTransaction: Omit<LocalTransaction, 'id'> = {
      date: data.date instanceof Date ? data.date : new Date(data.date),
      amount: data.amount,
      type: data.type,
      category: data.category,
      isOptional: data.isOptional ?? false,
      description: data.description ?? null,
      localId,
      synced: false,
    };
    
    return new Promise((resolve, reject) => {
      const request = store.add(localTransaction);
      request.onsuccess = () => {
        const id = request.result as number;
        resolve({
          id,
          date: localTransaction.date,
          amount: localTransaction.amount,
          type: localTransaction.type,
          category: localTransaction.category,
          isOptional: localTransaction.isOptional,
          description: localTransaction.description,
        } as Transaction);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async markTransactionSynced(localId: number, serverId: number): Promise<void> {
    const store = await this.getStore('transactions', 'readwrite');
    
    return new Promise((resolve, reject) => {
      const getRequest = store.get(localId);
      getRequest.onsuccess = () => {
        const existing = getRequest.result;
        if (existing) {
          store.delete(localId);
          store.put({
            ...existing,
            id: serverId,
            serverId,
            synced: true,
            localId: undefined,
          });
        }
        resolve();
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  async updateTransaction(id: number, updates: Partial<InsertTransaction>): Promise<Transaction> {
    const store = await this.getStore('transactions', 'readwrite');
    
    return new Promise((resolve, reject) => {
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        const existing = getRequest.result;
        if (!existing) {
          reject(new Error('Transaction not found'));
          return;
        }
        
        const updated = {
          ...existing,
          ...updates,
          date: updates.date 
            ? (updates.date instanceof Date ? updates.date.toISOString() : updates.date)
            : existing.date,
        };
        
        const putRequest = store.put(updated);
        putRequest.onsuccess = () => {
          resolve({
            id: updated.serverId || updated.id,
            date: new Date(updated.date),
            amount: updated.amount,
            type: updated.type,
            category: updated.category,
            isOptional: updated.isOptional,
            description: updated.description,
          } as Transaction);
        };
        putRequest.onerror = () => reject(putRequest.error);
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  async deleteTransaction(id: number): Promise<void> {
    const store = await this.getStore('transactions', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getSettings(): Promise<Settings | null> {
    const store = await this.getStore('settings');
    return new Promise((resolve, reject) => {
      const request = store.get(1);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });
  }

  async saveSettings(settings: Settings): Promise<void> {
    const store = await this.getStore('settings', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put({ ...settings, id: 1 });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async addPendingChange(change: Omit<PendingChange, 'id' | 'timestamp'>): Promise<void> {
    const store = await this.getStore('pendingChanges', 'readwrite');
    const pendingChange: PendingChange = {
      ...change,
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
    };
    
    return new Promise((resolve, reject) => {
      const request = store.add(pendingChange);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getPendingChanges(): Promise<PendingChange[]> {
    const store = await this.getStore('pendingChanges');
    return new Promise((resolve, reject) => {
      const index = store.index('timestamp');
      const request = index.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async removePendingChange(id: string): Promise<void> {
    const store = await this.getStore('pendingChanges', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getUnsyncedTransactions(): Promise<LocalTransaction[]> {
    const store = await this.getStore('transactions');
    return new Promise((resolve, reject) => {
      const index = store.index('synced');
      const request = index.getAll(IDBKeyRange.only(false));
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  }

  async setLastSync(timestamp: number): Promise<void> {
    const store = await this.getStore('syncMeta', 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put({ key: 'lastSync', value: timestamp });
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getLastSync(): Promise<number | null> {
    const store = await this.getStore('syncMeta');
    return new Promise((resolve, reject) => {
      const request = store.get('lastSync');
      request.onsuccess = () => resolve(request.result?.value || null);
      request.onerror = () => reject(request.error);
    });
  }
}

export const offlineStorage = new OfflineStorage();
