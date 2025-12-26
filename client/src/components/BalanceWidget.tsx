import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSettings, useUpdateSettings } from "@/hooks/use-settings";
import { useTransactions } from "@/hooks/use-transactions";
import { Wallet, Settings2, TrendingUp, TrendingDown } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { motion } from "framer-motion";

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

  const initial = settings?.initialBalance || 0;
  const totalIncome = transactions?.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0) || 0;
  const totalExpense = transactions?.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0) || 0;
  const currentBalance = initial + totalIncome - totalExpense;

  return (
    <>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -4 }}
        onClick={handleOpen}
        className="group cursor-pointer relative overflow-hidden bg-gradient-to-br from-white to-muted/30 dark:from-card dark:to-card/50 border border-border/50 rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 hover:border-primary/30"
      >
        <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <Settings2 className="w-5 h-5 text-muted-foreground animate-float" />
        </div>

        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4 text-muted-foreground">
            <div className="p-3 bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg">
              <Wallet className="w-5 h-5 text-primary" />
            </div>
            <span className="font-medium text-sm tracking-wide uppercase">Текущий баланс</span>
          </div>
          
          <h2 className="text-5xl font-display font-bold tracking-tight text-foreground mb-6 group-hover:text-primary transition-colors">
            {formatCurrency(currentBalance)}
          </h2>

          <div className="flex gap-8">
            <motion.div 
              whileHover={{ scale: 1.05 }}
              className="flex items-center gap-2.5 p-3 rounded-lg bg-[hsl(var(--income))/8] border border-[hsl(var(--income))/20]"
            >
              <TrendingUp className="w-4 h-4 text-[hsl(var(--income))]" />
              <div>
                <div className="text-xs text-muted-foreground">Доход</div>
                <span className="font-bold text-[hsl(var(--income))]">{formatCurrency(totalIncome)}</span>
              </div>
            </motion.div>
            <motion.div 
              whileHover={{ scale: 1.05 }}
              className="flex items-center gap-2.5 p-3 rounded-lg bg-[hsl(var(--expense))/8] border border-[hsl(var(--expense))/20]"
            >
              <TrendingDown className="w-4 h-4 text-[hsl(var(--expense))]" />
              <div>
                <div className="text-xs text-muted-foreground">Расход</div>
                <span className="font-bold text-[hsl(var(--expense))]">{formatCurrency(totalExpense)}</span>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[425px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl">Установить начальный баланс</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-5 pt-4">
            <div className="space-y-2">
              <Label className="text-base">Начальная сумма</Label>
              <div className="relative">
                <Input
                  type="number"
                  step="0.01"
                  value={initialBalanceInput}
                  onChange={(e) => setInitialBalanceInput(e.target.value)}
                  className="font-mono text-lg pl-8"
                  placeholder="0.00"
                />
                <span className="absolute left-3 top-3 text-muted-foreground">₽</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Это ваш остаток на начало года.
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={updateSettings.isPending}>
              {updateSettings.isPending ? "Сохранение..." : "Сохранить баланс"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
