import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useCreateTransaction, useUpdateTransaction, useDeleteTransaction } from "@/hooks/use-transactions";
import { type InsertTransaction, type Transaction } from "@shared/schema";
import { format } from "date-fns";
import { ArrowLeftRight, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultDate?: Date;
  transaction?: Transaction | null; // If provided, we are in edit mode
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

  // Initialize form when modal opens or transaction changes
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
    if (confirm("Are you sure you want to delete this transaction?")) {
      await deleteMutation.mutateAsync(transaction.id);
      onClose();
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] rounded-2xl p-0 overflow-hidden bg-card border-border/50 shadow-2xl">
        <div className={`h-2 w-full ${type === 'income' ? 'bg-[hsl(var(--income))]' : 'bg-[hsl(var(--expense))]'}`} />
        
        <div className="px-6 py-6">
          <DialogHeader className="mb-6">
            <DialogTitle className="flex justify-between items-center text-2xl font-display">
              {transaction ? "Edit Transaction" : "New Transaction"}
              {transaction && (
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={handleDelete}
                  className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="w-5 h-5" />
                </Button>
              )}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Type Toggle */}
            <div className="flex bg-muted rounded-xl p-1">
              <button
                type="button"
                onClick={() => setType("income")}
                className={cn(
                  "flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200",
                  type === "income" 
                    ? "bg-[hsl(var(--income))] text-[hsl(var(--income-foreground))] shadow-md" 
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Income
              </button>
              <button
                type="button"
                onClick={() => setType("expense")}
                className={cn(
                  "flex-1 py-2 rounded-lg text-sm font-semibold transition-all duration-200",
                  type === "expense" 
                    ? "bg-[hsl(var(--expense))] text-[hsl(var(--expense-foreground))] shadow-md" 
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Expense
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Amount</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-muted-foreground font-mono">$</span>
                    <Input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0.00"
                      className="pl-7 font-mono text-lg"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    required
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Category</Label>
                <Input
                  required
                  placeholder={type === 'income' ? "e.g., Salary, Bonus" : "e.g., Groceries, Rent"}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Description (Optional)</Label>
                <Input
                  placeholder="Add details..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <Checkbox
                  id="optional"
                  checked={isOptional}
                  onCheckedChange={(c) => setIsOptional(!!c)}
                  className="border-muted-foreground/50 data-[state=checked]:bg-[hsl(var(--optional))] data-[state=checked]:border-[hsl(var(--optional))]"
                />
                <Label 
                  htmlFor="optional" 
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  This is optional spending
                </Label>
              </div>
            </div>

            <Button 
              type="submit" 
              disabled={isPending}
              className={cn(
                "w-full h-12 text-lg font-semibold rounded-xl shadow-lg transition-all hover:-translate-y-0.5 active:translate-y-0",
                type === "income" 
                  ? "bg-[hsl(var(--income))] hover:bg-[hsl(var(--income))/90] shadow-[hsl(var(--income))/20]" 
                  : "bg-[hsl(var(--expense))] hover:bg-[hsl(var(--expense))/90] shadow-[hsl(var(--expense))/20]"
              )}
            >
              {isPending ? "Saving..." : (transaction ? "Update Transaction" : "Add Transaction")}
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
