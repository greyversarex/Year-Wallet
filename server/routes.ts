import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.get(api.transactions.list.path, async (req, res) => {
    const transactions = await storage.getTransactions();
    res.json(transactions);
  });

  app.post(api.transactions.create.path, async (req, res) => {
    try {
      const input = api.transactions.create.input.parse(req.body);
      const transaction = await storage.createTransaction(input);
      res.status(201).json(transaction);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.')
        });
      }
      throw err;
    }
  });

  app.put(api.transactions.update.path, async (req, res) => {
     try {
        const id = Number(req.params.id);
        const input = api.transactions.update.input.parse(req.body);
        const updated = await storage.updateTransaction(id, input);
        if (!updated) return res.status(404).json({ message: "Not found" });
        res.json(updated);
     } catch (err) {
        if (err instanceof z.ZodError) {
             return res.status(400).json({ message: err.errors[0].message });
        }
        throw err;
     }
  });

  app.delete(api.transactions.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteTransaction(id);
    res.status(204).send();
  });

  app.get(api.settings.get.path, async (req, res) => {
    const settings = await storage.getSettings();
    res.json(settings || { initialBalance: 0 });
  });

  app.post(api.settings.update.path, async (req, res) => {
    try {
        const input = api.settings.update.input.parse(req.body);
        const updated = await storage.updateSettings(input);
        res.json(updated);
    } catch (err) {
        if (err instanceof z.ZodError) {
             return res.status(400).json({ message: err.errors[0].message });
        }
        throw err;
    }
  });

  // Seed data
  const existing = await storage.getTransactions();
  if (existing.length === 0) {
      const today = new Date();
      await storage.createTransaction({
          date: today,
          amount: 5000,
          type: "income",
          category: "Зарплата",
          isOptional: false,
          description: "Ежемесячная зарплата"
      });
      await storage.createTransaction({
          date: today,
          amount: 2000,
          type: "expense",
          category: "Аренда",
          isOptional: false,
          description: "Аренда квартиры"
      });
      await storage.createTransaction({
          date: today,
          amount: 150,
          type: "expense",
          category: "Кофе",
          isOptional: true,
          description: "Старбакс"
      });
      
      // Seed settings if not exists
      const settings = await storage.getSettings();
      if (!settings) {
          await storage.updateSettings({ initialBalance: 10000 });
      }
  }

  return httpServer;
}
