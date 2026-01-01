import { type Transaction, type Settings, type InsertTransaction } from "@shared/schema";

const DB_NAME = 'MoyGodDB';
const DB_VERSION = 4;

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
        
        if (!db.objectStoreNames.contains('transactions')) {
          const txStore = db.createObjectStore('transactions', { keyPath: 'id', autoIncrement: true });
          txStore.createIndex('date', 'date', { unique: false });
        }

        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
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
        const transactions = request.result.map((t: { id: number; date: string; amount: number; type: string; category: string; isOptional: boolean; description: string | null }) => ({
          id: t.id,
          date: new Date(t.date),
          amount: t.amount,
          type: t.type as "income" | "expense",
          category: t.category,
          isOptional: t.isOptional,
          description: t.description,
        }));
        resolve(transactions);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async addTransaction(data: InsertTransaction): Promise<Transaction> {
    const store = await this.getStore('transactions', 'readwrite');
    
    const dateStr = data.date instanceof Date ? data.date.toISOString() : data.date;
    
    const transaction = {
      date: dateStr,
      amount: data.amount,
      type: data.type,
      category: data.category,
      isOptional: data.isOptional ?? false,
      description: data.description ?? null,
    };
    
    return new Promise((resolve, reject) => {
      const request = store.add(transaction);
      request.onsuccess = () => {
        const id = request.result as number;
        resolve({
          id,
          date: new Date(dateStr),
          amount: transaction.amount,
          type: transaction.type as "income" | "expense",
          category: transaction.category,
          isOptional: transaction.isOptional,
          description: transaction.description,
        });
      };
      request.onerror = () => reject(request.error);
    });
  }

  async updateTransaction(id: number, updates: Partial<InsertTransaction>): Promise<Transaction> {
    const store = await this.getStore('transactions', 'readwrite');
    
    return new Promise((resolve, reject) => {
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        const existing = getRequest.result;
        if (!existing) {
          reject(new Error('Транзакция не найдена'));
          return;
        }
        
        const dateStr = updates.date 
          ? (updates.date instanceof Date ? updates.date.toISOString() : updates.date)
          : existing.date;
        
        const updated = {
          ...existing,
          ...updates,
          date: dateStr,
        };
        
        const putRequest = store.put(updated);
        putRequest.onsuccess = () => {
          resolve({
            id: updated.id,
            date: new Date(updated.date),
            amount: updated.amount,
            type: updated.type as "income" | "expense",
            category: updated.category,
            isOptional: updated.isOptional,
            description: updated.description,
          });
        };
        putRequest.onerror = () => reject(putRequest.error);
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  async deleteTransaction(id: number): Promise<void> {
    const store = await this.getStore('transactions', 'readwrite');
    return new Promise((resolve, reject) => {
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        if (!getRequest.result) {
          reject(new Error('Транзакция не найдена'));
          return;
        }
        const deleteRequest = store.delete(id);
        deleteRequest.onsuccess = () => resolve();
        deleteRequest.onerror = () => reject(deleteRequest.error);
      };
      getRequest.onerror = () => reject(getRequest.error);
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
}

export const offlineStorage = new OfflineStorage();
