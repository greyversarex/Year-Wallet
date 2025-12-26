import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSettings, useUpdateSettings } from "@/hooks/use-settings";
import { useTransactions } from "@/hooks/use-transactions";
import { Wallet, Settings2, ArrowUpCircle, ArrowDownCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export function BalanceWidget() {
  const { data: settings } = useSettings();
  const { data: transactions } = useTransactions();
  const updateSettings = useUpdateSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [initialBalanceInput, setInitialBalanceInput] = useState("");

  const handleOpen = () => {
    setInitialBalanceInput(settings ? (settings.initialBalance / 100).toFixed(2) : "0.00");
    setIsOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Math.round(parseFloat(initialBalanceInput) * 100);
    await updateSettings.mutateAsync({ initialBalance: val });
    setIsOpen(false);
  };

  // Calculate current balance
  const initial = settings?.initialBalance || 0;
  const totalIncome = transactions?.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0) || 0;
  const totalExpense = transactions?.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0) || 0;
  const currentBalance = initial + totalIncome - totalExpense;

  return (
    <>
      <div 
        onClick={handleOpen}
        className="group cursor-pointer relative overflow-hidden bg-card border border-border/50 rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 hover:border-primary/20"
      >
        <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
          <Settings2 className="w-4 h-4 text-muted-foreground" />
        </div>

        <div className="flex items-center gap-3 mb-2 text-muted-foreground">
          <div className="p-2 bg-primary/5 rounded-lg">
            <Wallet className="w-5 h-5 text-primary" />
          </div>
          <span className="font-medium text-sm tracking-wide uppercase">Current Balance</span>
        </div>
        
        <div className="mt-2">
          <h2 className="text-4xl font-display font-bold tracking-tight text-foreground">
            {formatCurrency(currentBalance)}
          </h2>
        </div>

        <div className="mt-6 flex gap-6 text-sm">
          <div className="flex items-center gap-2 text-[hsl(var(--income))]">
            <ArrowUpCircle className="w-4 h-4" />
            <span className="font-semibold">{formatCurrency(totalIncome)}</span>
          </div>
          <div className="flex items-center gap-2 text-[hsl(var(--expense))]">
            <ArrowDownCircle className="w-4 h-4" />
            <span className="font-semibold">{formatCurrency(totalExpense)}</span>
          </div>
        </div>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[400px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Set Initial Balance</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label>Starting Amount (Jan 1st)</Label>
              <Input
                type="number"
                step="0.01"
                value={initialBalanceInput}
                onChange={(e) => setInitialBalanceInput(e.target.value)}
                className="font-mono text-lg"
              />
              <p className="text-xs text-muted-foreground">
                This is your carry-over balance from the previous year.
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={updateSettings.isPending}>
              {updateSettings.isPending ? "Saving..." : "Save Balance"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
