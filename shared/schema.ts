import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  date: timestamp("date").notNull(),
  amount: integer("amount").notNull(), // Stored in cents or smallest unit
  type: text("type", { enum: ["income", "expense"] }).notNull(),
  category: text("category").notNull(), // Source or Destination
  isOptional: boolean("is_optional").default(false),
  description: text("description"),
});

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  date: timestamp("date").notNull(),
  name: text("name").notNull(),
  completed: boolean("completed").default(false),
});

export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  initialBalance: integer("initial_balance").default(0).notNull(),
});

// Extend schema to coerce date strings to Date objects for API handling
export const insertTransactionSchema = createInsertSchema(transactions)
  .omit({ id: true })
  .extend({
    date: z.coerce.date(),
  });

export const insertSettingsSchema = createInsertSchema(settings).omit({ id: true });

export const insertTaskSchema = createInsertSchema(tasks)
  .omit({ id: true })
  .extend({
    date: z.coerce.date(),
  });

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;
export type Settings = typeof settings.$inferSelect;
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
