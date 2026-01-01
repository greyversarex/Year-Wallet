import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { useTransactions } from "@/hooks/use-transactions";
import { BalanceWidget } from "@/components/BalanceWidget";
import { Navigation } from "@/components/Navigation";
import { SyncStatus } from "@/components/SyncStatus";
import { MONTHS, formatCurrency } from "@/lib/utils";
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Sparkles, Download, Upload, PieChart } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { offlineStorage } from "@/lib/offlineStorage";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { queryClient } from "@/lib/queryClient";

export default function Home() {
  const [_, setLocation] = useLocation();
  const [year, setYear] = useState(new Date().getFullYear());
  const { data: transactions, isLoading } = useTransactions();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    try {
      const jsonData = await offlineStorage.exportData();
      const blob = new Blob([jsonData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `moy-god-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({
        title: "Экспорт завершён",
        description: "Данные сохранены в файл",
      });
    } catch (error) {
      toast({
        title: "Ошибка экспорта",
        description: error instanceof Error ? error.message : "Не удалось экспортировать данные",
        variant: "destructive",
      });
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const result = await offlineStorage.importData(text);
      await queryClient.invalidateQueries({ queryKey: ['transactions'] });
      await queryClient.invalidateQueries({ queryKey: ['settings'] });
      toast({
        title: "Импорт завершён",
        description: `Загружено транзакций: ${result.transactionsCount}`,
      });
    } catch (error) {
      toast({
        title: "Ошибка импорта",
        description: error instanceof Error ? error.message : "Не удалось импортировать данные",
        variant: "destructive",
      });
    }
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted/30">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 rounded-full bg-muted mb-4"></div>
          <div className="h-4 w-32 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  const monthlyData = MONTHS.map((name, index) => {
    const monthTransactions = transactions?.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === index && d.getFullYear() === year;
    }) || [];

    const income = monthTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const expense = monthTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    return { name, income, expense, delta: income - expense, index };
  });

  const totalIncome = monthlyData.reduce((acc, m) => acc + m.income, 0);
  const totalExpense = monthlyData.reduce((acc, m) => acc + m.expense, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-2"
          >
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-4xl font-display font-bold text-foreground">Мой Год</h1>
              <Sparkles className="w-6 h-6 text-[hsl(var(--primary))]" />
              <SyncStatus />
              <div className="flex items-center gap-1">
                <Button 
                  size="icon" 
                  variant="ghost" 
                  onClick={handleExport}
                  title="Экспорт данных"
                  data-testid="button-export"
                >
                  <Download className="w-4 h-4" />
                </Button>
                <Button 
                  size="icon" 
                  variant="ghost" 
                  onClick={() => fileInputRef.current?.click()}
                  title="Импорт данных"
                  data-testid="button-import"
                >
                  <Upload className="w-4 h-4" />
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="hidden"
                  data-testid="input-import-file"
                />
              </div>
            </div>
            <p className="text-muted-foreground text-lg">Управляйте своими финансами с уверенностью</p>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2 bg-white dark:bg-card p-1.5 rounded-2xl shadow-lg border border-border/50 backdrop-blur-sm"
          >
             <button 
               onClick={() => setYear(y => y - 1)}
               className="p-2.5 hover:bg-muted rounded-xl transition-all duration-200 hover:scale-105"
             >
               <ChevronLeft className="w-5 h-5 text-muted-foreground" />
             </button>
             <span className="text-2xl font-display font-bold px-6 min-w-20 text-center">{year}</span>
             <button 
               onClick={() => setYear(y => y + 1)}
               className="p-2.5 hover:bg-muted rounded-xl transition-all duration-200 hover:scale-105"
             >
               <ChevronRight className="w-5 h-5 text-muted-foreground" />
             </button>
          </motion.div>

          <Navigation />
        </header>

        {/* Top Widget Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
          >
            <BalanceWidget />
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2 bg-card rounded-2xl p-6 shadow-lg border border-border/50"
          >
            <div className="flex items-center gap-2 mb-4">
              <PieChart className="w-5 h-5 text-[hsl(var(--primary))]" />
              <h2 className="text-xl font-display font-bold">Топ расходов за {year}</h2>
            </div>
            
            {(() => {
              const yearExpenses = transactions?.filter(t => {
                const d = new Date(t.date);
                return t.type === 'expense' && d.getFullYear() === year;
              }) || [];
              
              const categoryTotals = yearExpenses.reduce((acc, t) => {
                acc[t.category] = (acc[t.category] || 0) + t.amount;
                return acc;
              }, {} as Record<string, number>);
              
              const sortedCategories = Object.entries(categoryTotals)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5);
              
              const maxAmount = sortedCategories[0]?.[1] || 1;
              const optionalTotal = yearExpenses.filter(t => t.isOptional).reduce((sum, t) => sum + t.amount, 0);
              const regularTotal = totalExpense - optionalTotal;
              
              if (sortedCategories.length === 0) {
                return (
                  <div className="text-muted-foreground text-center py-8">
                    Нет расходов за {year} год
                  </div>
                );
              }
              
              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="bg-blue-50 dark:bg-blue-950/50 rounded-xl p-3">
                      <div className="text-xs text-blue-600 dark:text-blue-400 mb-1">Обычные</div>
                      <div className="text-lg font-bold text-blue-700 dark:text-blue-300">{formatCurrency(regularTotal)}</div>
                    </div>
                    <div className="bg-orange-50 dark:bg-orange-950/50 rounded-xl p-3">
                      <div className="text-xs text-orange-600 dark:text-orange-400 mb-1">Необязательные</div>
                      <div className="text-lg font-bold text-orange-600 dark:text-orange-300">{formatCurrency(optionalTotal)}</div>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    {sortedCategories.map(([category, amount], idx) => (
                      <div key={category} className="flex items-center gap-3">
                        <span className="text-xs font-bold text-muted-foreground w-4">{idx + 1}</span>
                        <div className="flex-1">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-sm font-medium truncate">{category}</span>
                            <span className="text-sm font-mono font-bold text-[hsl(var(--expense))]">{formatCurrency(amount)}</span>
                          </div>
                          <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-[hsl(var(--expense))] rounded-full transition-all duration-500" 
                              style={{ width: `${(amount / maxAmount) * 100}%` }} 
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </motion.div>
        </div>

        {/* Monthly Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {monthlyData.map((month, i) => (
            <motion.div
              key={month.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => setLocation(`/month/${year}/${month.index}`)}
              className="group cursor-pointer bg-card hover:bg-white dark:hover:bg-card hover:shadow-2xl transition-all duration-300 rounded-2xl border border-border/50 hover:border-primary/30 shadow-lg p-6 relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              
              <div className="relative z-10 flex justify-between items-start mb-6">
                <h3 className="text-xl font-bold font-display text-foreground group-hover:text-primary transition-colors">
                  {month.name}
                </h3>
                <div className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-bold transition-all",
                  month.delta >= 0 
                    ? "bg-[hsl(var(--income))/15] text-[hsl(var(--income))]" 
                    : "bg-[hsl(var(--expense))/15] text-[hsl(var(--expense))]"
                )}>
                  {month.delta >= 0 ? "+" : ""}{formatCurrency(month.delta)}
                </div>
              </div>

              <div className="relative z-10 space-y-4 flex-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <TrendingUp className="w-4 h-4 text-[hsl(var(--income))]" />
                    <span className="font-medium">Доход</span>
                  </div>
                  <span className="font-mono font-bold text-[hsl(var(--income))]">{formatCurrency(month.income)}</span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[hsl(var(--income))] rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min((month.income / Math.max(...monthlyData.map(m => m.income), 1)) * 100, 100)}%` }} 
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <TrendingDown className="w-4 h-4 text-[hsl(var(--expense))]" />
                    <span className="font-medium">Расход</span>
                  </div>
                  <span className="font-mono font-bold text-[hsl(var(--expense))]">{formatCurrency(month.expense)}</span>
                </div>
                <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[hsl(var(--expense))] rounded-full transition-all duration-500" 
                    style={{ width: `${Math.min((month.expense / Math.max(...monthlyData.map(m => m.expense), 1)) * 100, 100)}%` }} 
                  />
                </div>

                {month.expense > 0 && (
                  <div className="pt-4 border-t border-border/50 mt-auto">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Необязательные</span>
                      <span className="text-[10px] font-bold text-[hsl(var(--optional))]">{(month.expense > 0 ? ((transactions?.filter(t => {
                        const d = new Date(t.date);
                        return d.getMonth() === month.index && d.getFullYear() === year && t.type === 'expense' && t.isOptional;
                      }).reduce((sum, t) => sum + t.amount, 0) || 0) / month.expense) * 100 : 0).toFixed(0)}%</span>
                    </div>
                    <div className="w-full h-1 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-[hsl(var(--optional))] rounded-full transition-all duration-500" 
                        style={{ width: `${(month.expense > 0 ? ((transactions?.filter(t => {
                          const d = new Date(t.date);
                          return d.getMonth() === month.index && d.getFullYear() === year && t.type === 'expense' && t.isOptional;
                        }).reduce((sum, t) => sum + t.amount, 0) || 0) / month.expense) * 100 : 0)}%` }} 
                      />
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
