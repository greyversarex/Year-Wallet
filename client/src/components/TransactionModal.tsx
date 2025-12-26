import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useCreateTransaction, useUpdateTransaction, useDeleteTransaction } from "@/hooks/use-transactions";
import { type InsertTransaction, type Transaction } from "@shared/schema";
import { format } from "date-fns";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultDate?: Date;
  transaction?: Transaction | null;
}

export function TransactionModal({ isOpen, onClose, defaultDate, transaction }: TransactionModalProps) {
  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const deleteMutation = useDeleteTransaction();

  const [type, setType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [isOptional, setIsOptional] = useState(false);
  const [dateStr, setDateStr] = useState("");

  useEffect(() => {
    if (isOpen) {
      if (transaction) {
        setType(transaction.type as "income" | "expense");
        setAmount((transaction.amount / 100).toFixed(2));
        setCategory(transaction.category);
        setDescription(transaction.description || "");
        setIsOptional(transaction.isOptional || false);
        setDateStr(format(new Date(transaction.date), "yyyy-MM-dd"));
      } else {
        setType("expense");
        setAmount("");
        setCategory("");
        setDescription("");
        setIsOptional(false);
        setDateStr(defaultDate ? format(defaultDate, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd"));
      }
    }
  }, [isOpen, transaction, defaultDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountInCents = Math.round(parseFloat(amount) * 100);
    const dateObj = new Date(dateStr);

    const payload: InsertTransaction = {
      type,
      amount: amountInCents,
      category,
      description,
      isOptional,
      date: dateObj,
    };

    if (transaction) {
      await updateMutation.mutateAsync({ id: transaction.id, ...payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
    onClose();
  };

  const handleDelete = async () => {
    if (!transaction) return;
    if (confirm("Вы уверены? Это действие нельзя отменить.")) {
      await deleteMutation.mutateAsync(transaction.id);
      onClose();
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[480px] rounded-2xl p-0 overflow-hidden bg-card border-border/50 shadow-2xl">
        <motion.div 
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          className={`h-1 w-full ${type === 'income' ? 'bg-gradient-to-r from-[hsl(var(--income))] to-[hsl(var(--income))/60]' : 'bg-gradient-to-r from-[hsl(var(--expense))] to-[hsl(var(--expense))/60]'}`} 
        />
        
        <div className="px-8 py-8">
          <DialogHeader className="mb-8">
            <DialogTitle className="flex justify-between items-center text-3xl font-display">
              {transaction ? "Редактировать операцию" : "Новая операция"}
              {transaction && (
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={handleDelete}
                  className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                >
                  <Trash2 className="w-5 h-5" />
                </Button>
              )}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Type Toggle - Fixed contrast */}
            <div className="flex gap-2 bg-muted rounded-xl p-1.5">
              <button
                type="button"
                onClick={() => setType("income")}
                style={type === "income" ? { textShadow: "0 2px 4px rgba(0,0,0,0.3)" } : {}}
                className={cn(
                  "flex-1 py-3 rounded-lg text-sm font-black transition-all duration-200 border uppercase tracking-wide",
                  type === "income" 
                    ? "bg-gradient-to-r from-[hsl(var(--income))] to-[hsl(var(--income))/80] text-white shadow-lg border-transparent" 
                    : "text-muted-foreground hover:text-foreground border-transparent"
                )}
              >
                Доход
              </button>
              <button
                type="button"
                onClick={() => setType("expense")}
                style={type === "expense" ? { textShadow: "0 2px 4px rgba(0,0,0,0.3)" } : {}}
                className={cn(
                  "flex-1 py-3 rounded-lg text-sm font-black transition-all duration-200 border uppercase tracking-wide",
                  type === "expense" 
                    ? "bg-gradient-to-r from-[hsl(var(--expense))] to-[hsl(var(--expense))/80] text-white shadow-lg border-transparent" 
                    : "text-muted-foreground hover:text-foreground border-transparent"
                )}
              >
                Расход
              </button>
            </div>

            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Сумма</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-3 text-muted-foreground font-mono">с</span>
                    <Input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0.00"
                      className="pl-8 font-mono text-lg"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Дата</Label>
                  <Input
                    type="date"
                    required
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">Категория</Label>
                <Input
                  required
                  placeholder={type === 'income' ? "Зарплата, Бонус..." : "Продукты, Квартира..."}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">Описание (опционально)</Label>
                <Input
                  placeholder="Добавьте детали..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="flex items-center space-x-3 pt-3 p-3 bg-[hsl(var(--optional))/8] border border-[hsl(var(--optional))/20] rounded-lg">
                <Checkbox
                  id="optional"
                  checked={isOptional}
                  onCheckedChange={(c) => setIsOptional(!!c)}
                  className="border-muted-foreground/50 data-[state=checked]:bg-[hsl(var(--optional))] data-[state=checked]:border-[hsl(var(--optional))]"
                />
                <Label 
                  htmlFor="optional" 
                  className="text-sm font-medium leading-none cursor-pointer"
                >
                  Необъязательная трата
                </Label>
              </div>
            </div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button 
                type="submit" 
                disabled={isPending}
                className={cn(
                  "w-full h-12 text-lg font-bold rounded-xl shadow-xl transition-all",
                  type === "income" 
                    ? "bg-gradient-to-r from-[hsl(var(--income))] to-[hsl(var(--income))/80] hover:shadow-[hsl(var(--income))/30] hover:shadow-2xl" 
                    : "bg-gradient-to-r from-[hsl(var(--expense))] to-[hsl(var(--expense))/80] hover:shadow-[hsl(var(--expense))/30] hover:shadow-2xl"
                )}
              >
                {isPending ? "Сохранение..." : (transaction ? "Обновить" : "Добавить операцию")}
              </Button>
            </motion.div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
