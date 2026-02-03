import { type Transaction, type Settings, type InsertTransaction, type Task, type InsertTask } from "@shared/schema";

const DB_NAME = 'MoyGodDB';
const DB_VERSION = 5;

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

        if (!db.objectStoreNames.contains('tasks')) {
          const taskStore = db.createObjectStore('tasks', { keyPath: 'id', autoIncrement: true });
          taskStore.createIndex('date', 'date', { unique: false });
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

  async getAllTasks(): Promise<Task[]> {
    const store = await this.getStore('tasks');
    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        const tasks = request.result.map((t: { id: number; date: string; name: string; completed: boolean }) => ({
          id: t.id,
          date: new Date(t.date),
          name: t.name,
          completed: t.completed ?? false,
        }));
        resolve(tasks);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async addTask(data: InsertTask): Promise<Task> {
    const store = await this.getStore('tasks', 'readwrite');
    
    const dateStr = data.date instanceof Date ? data.date.toISOString() : data.date;
    
    const task = {
      date: dateStr,
      name: data.name,
      completed: data.completed ?? false,
    };
    
    return new Promise((resolve, reject) => {
      const request = store.add(task);
      request.onsuccess = () => {
        const id = request.result as number;
        resolve({
          id,
          date: new Date(dateStr),
          name: task.name,
          completed: task.completed,
        });
      };
      request.onerror = () => reject(request.error);
    });
  }

  async updateTask(id: number, updates: Partial<InsertTask>): Promise<Task> {
    const store = await this.getStore('tasks', 'readwrite');
    
    return new Promise((resolve, reject) => {
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        const existing = getRequest.result;
        if (!existing) {
          reject(new Error('Задача не найдена'));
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
            name: updated.name,
            completed: updated.completed ?? false,
          });
        };
        putRequest.onerror = () => reject(putRequest.error);
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  async deleteTask(id: number): Promise<void> {
    const store = await this.getStore('tasks', 'readwrite');
    return new Promise((resolve, reject) => {
      const getRequest = store.get(id);
      getRequest.onsuccess = () => {
        if (!getRequest.result) {
          reject(new Error('Задача не найдена'));
          return;
        }
        const deleteRequest = store.delete(id);
        deleteRequest.onsuccess = () => resolve();
        deleteRequest.onerror = () => reject(deleteRequest.error);
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  async exportData(): Promise<string> {
    const transactions = await this.getAllTransactions();
    const settings = await this.getSettings();
    
    const exportPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      transactions: transactions.map(t => ({
        ...t,
        date: t.date instanceof Date ? t.date.toISOString() : t.date,
      })),
      settings,
    };
    
    return JSON.stringify(exportPayload, null, 2);
  }

  async importData(jsonString: string): Promise<{ transactionsCount: number }> {
    let data: {
      version?: number;
      transactions?: Array<{
        id?: number;
        date: string;
        amount: number;
        type: string;
        category: string;
        isOptional?: boolean;
        description?: string | null;
      }>;
      settings?: Settings | null;
    };
    
    try {
      data = JSON.parse(jsonString);
    } catch {
      throw new Error('Неверный формат файла');
    }
    
    if (!data.transactions || !Array.isArray(data.transactions)) {
      throw new Error('Файл не содержит транзакций');
    }
    
    const validatedTransactions: Array<{
      date: string;
      amount: number;
      type: string;
      category: string;
      isOptional: boolean;
      description: string | null;
    }> = [];
    
    for (let i = 0; i < data.transactions.length; i++) {
      const t = data.transactions[i];
      
      if (!t.date || typeof t.date !== 'string') {
        throw new Error(`Транзакция ${i + 1}: отсутствует или неверная дата`);
      }
      
      const parsedDate = new Date(t.date);
      if (isNaN(parsedDate.getTime())) {
        throw new Error(`Транзакция ${i + 1}: неверный формат даты`);
      }
      
      if (typeof t.amount !== 'number' || isNaN(t.amount) || t.amount < 0) {
        throw new Error(`Транзакция ${i + 1}: неверная сумма`);
      }
      
      if (t.type !== 'income' && t.type !== 'expense') {
        throw new Error(`Транзакция ${i + 1}: тип должен быть 'income' или 'expense'`);
      }
      
      if (!t.category || typeof t.category !== 'string') {
        throw new Error(`Транзакция ${i + 1}: отсутствует категория`);
      }
      
      validatedTransactions.push({
        date: parsedDate.toISOString(),
        amount: Number(t.amount),
        type: t.type,
        category: t.category,
        isOptional: Boolean(t.isOptional),
        description: t.description ?? null,
      });
    }
    
    await this.init();
    
    const txStore = await this.getStore('transactions', 'readwrite');
    await new Promise<void>((resolve, reject) => {
      const clearRequest = txStore.clear();
      clearRequest.onsuccess = () => resolve();
      clearRequest.onerror = () => reject(clearRequest.error);
    });
    
    for (const t of validatedTransactions) {
      const store = await this.getStore('transactions', 'readwrite');
      await new Promise<void>((resolve, reject) => {
        const request = store.add(t);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      });
    }
    
    if (data.settings) {
      await this.saveSettings(data.settings);
    }
    
    return { transactionsCount: validatedTransactions.length };
  }
}

export const offlineStorage = new OfflineStorage();
