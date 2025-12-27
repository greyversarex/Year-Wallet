import { useState, useMemo } from "react";
import { useRoute, useLocation } from "wouter";
import { useTransactions } from "@/hooks/use-transactions";
import { TransactionModal } from "@/components/TransactionModal";
import { formatCurrency, MONTHS } from "@/lib/utils";
import { ArrowLeft, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format, getDaysInMonth } from "date-fns";
import { cn } from "@/lib/utils";
import { type Transaction } from "@shared/schema";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { motion } from "framer-motion";

const ru = {
  'Mon': 'Пн',
  'Tue': 'Вт',
  'Wed': 'Ср',
  'Thu': 'Чт',
  'Fri': 'Пт',
  'Sat': 'Сб',
  'Sun': 'Вс',
};

export default function MonthDetail() {
  const [match, params] = useRoute("/month/:year/:monthIndex");
  const [_, setLocation] = useLocation();
  const { data: allTransactions } = useTransactions();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  if (!match || !params) return null;

  const year = parseInt(params.year);
  const monthIndex = parseInt(params.monthIndex);
  const monthName = MONTHS[monthIndex];
  
  const daysInMonth = getDaysInMonth(new Date(year, monthIndex));
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const monthTransactions = useMemo(() => {
    if (!allTransactions) return [];
    return allTransactions.filter(t => {
      const d = new Date(t.date);
      return d.getFullYear() === year && d.getMonth() === monthIndex;
    });
  }, [allTransactions, year, monthIndex]);

  const transactionsByDay = useMemo(() => {
    const map = new Map<number, Transaction[]>();
    monthTransactions.forEach(t => {
      const day = new Date(t.date).getDate();
      const list = map.get(day) || [];
      list.push(t);
      map.set(day, list);
    });
    return map;
  }, [monthTransactions]);

  const handleAddTransaction = (day?: number) => {
    const date = day 
      ? new Date(year, monthIndex, day)
      : new Date(year, monthIndex, 1);
    setSelectedDate(date);
    setEditingTransaction(null);
    setIsModalOpen(true);
  };

  const handleEditTransaction = (t: Transaction) => {
    setEditingTransaction(t);
    setSelectedDate(new Date(t.date));
    setIsModalOpen(true);
  };

  const totalIncome = monthTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = monthTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);

  const optionalSpending = monthTransactions
    .filter(t => t.type === 'expense' && t.isOptional)
    .reduce((sum, t) => sum + t.amount, 0);

  const optionalPercent = totalExpense > 0 ? (optionalSpending / totalExpense) * 100 : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/20 flex flex-col h-screen overflow-hidden">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-white to-muted/50 dark:from-card dark:to-card/80 border-b border-border/50 p-4 sm:px-8 shadow-lg z-10"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setLocation("/")}
              className="hover:bg-muted rounded-xl transition-all hover:scale-105"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-display font-bold flex items-center gap-2">
                {monthName} <span className="text-muted-foreground font-normal">{year}</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-6">
             {totalExpense > 0 && (
               <div className="hidden lg:flex items-center gap-4 bg-white dark:bg-card px-4 py-2 rounded-xl border border-border/50">
                 <div className="text-right">
                   <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Необязательные</div>
                   <div className="text-sm font-mono font-bold text-[hsl(var(--optional))]">{optionalPercent.toFixed(1)}%</div>
                 </div>
                 <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                   <div 
                     className="h-full bg-[hsl(var(--optional))] rounded-full transition-all duration-500" 
                     style={{ width: `${optionalPercent}%` }} 
                   />
                 </div>
               </div>
             )}
             <div className="hidden sm:block text-right bg-white dark:bg-card px-4 py-3 rounded-xl border border-border/50">
               <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Баланс</div>
               <div className={cn(
                 "text-lg font-mono font-bold",
                 (totalIncome - totalExpense) >= 0 ? "text-[hsl(var(--income))]" : "text-[hsl(var(--expense))]"
               )}>
                 {formatCurrency(totalIncome - totalExpense)}
               </div>
             </div>
             <Button 
               onClick={() => handleAddTransaction()} 
               className="rounded-xl shadow-lg bg-gradient-to-r from-[hsl(var(--primary))] to-[hsl(var(--primary))/80] hover:shadow-xl transition-all hover:scale-105"
             >
               <Plus className="w-4 h-4 mr-2" />
               Добавить
             </Button>
          </div>
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden max-w-7xl mx-auto w-full">
        
        {/* Timeline Sidebar */}
        <motion.div 
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-20 sm:w-24 bg-white dark:bg-card border-r border-border overflow-y-auto custom-scrollbar flex-shrink-0"
        >
          {days.map(day => {
            const hasData = transactionsByDay.has(day);
            const date = new Date(year, monthIndex, day);
            const isToday = new Date().toDateString() === date.toDateString();
            
            return (
              <div 
                key={day}
                onClick={() => document.getElementById(`day-${day}`)?.scrollIntoView({ behavior: 'smooth' })}
                className={cn(
                  "h-20 flex flex-col items-center justify-center border-b border-border/40 cursor-pointer transition-all hover:bg-muted/50 relative",
                  isToday && "bg-primary/5 border-primary/30"
                )}
              >
                <span className="text-xs text-muted-foreground font-medium uppercase">
                  {ru[format(date, 'EEE') as keyof typeof ru] || format(date, 'EEE')}
                </span>
                <span className={cn(
                  "text-lg font-bold font-mono transition-colors",
                  isToday ? "text-primary text-xl" : "text-foreground"
                )}>
                  {day}
                </span>
                {hasData && (
                  <div className="absolute bottom-2 flex gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--income))]" />
                    <div className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--expense))]" />
                  </div>
                )}
              </div>
            );
          })}
        </motion.div>

        {/* Transaction Area */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-8 bg-gradient-to-b from-transparent to-primary/5"
        >
          <div className="space-y-12 pb-20">
            {days.map(day => {
              const txs = transactionsByDay.get(day) || [];
              if (txs.length === 0) {
                return (
                  <div id={`day-${day}`} key={day} className="group flex gap-4 opacity-40 hover:opacity-100 transition-opacity">
                    <div className="w-16 flex-shrink-0 pt-2 text-right">
                       <span className="text-sm font-mono text-muted-foreground">{format(new Date(year, monthIndex, day), 'MMM dd')}</span>
                    </div>
                    <div className="flex-1 border-t border-dashed border-border/50 mt-4 flex items-center">
                       <Button 
                         variant="ghost" 
                         size="sm" 
                         className="opacity-0 group-hover:opacity-100 -ml-4 mt-2 text-xs text-muted-foreground hover:text-primary transition-all"
                         onClick={() => handleAddTransaction(day)}
                       >
                         <Plus className="w-3 h-3 mr-1" /> Добавить
                       </Button>
                    </div>
                  </div>
                );
              }

              return (
                <motion.div 
                  id={`day-${day}`} 
                  key={day} 
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  className="flex gap-4 sm:gap-8"
                >
                  {/* Date Column */}
                  <div className="w-16 sm:w-20 flex-shrink-0 pt-2 text-right">
                    <div className="text-3xl font-display font-bold text-foreground">{day}</div>
                    <div className="text-xs text-muted-foreground font-medium uppercase">
                      {ru[format(new Date(year, monthIndex, day), 'EEE') as keyof typeof ru] || format(new Date(year, monthIndex, day), 'EEE')}
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="mt-2 h-6 text-xs px-2 hover:bg-primary/10 hover:text-primary transition-all"
                      onClick={() => handleAddTransaction(day)}
                    >
                      <Plus className="w-3 h-3" />
                    </Button>
                  </div>

                  {/* Transactions Grid */}
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Income Column */}
                    <div className="space-y-3">
                      {txs.filter(t => t.type === 'income').map(t => (
                        <TransactionCard key={t.id} transaction={t} onClick={() => handleEditTransaction(t)} />
                      ))}
                    </div>

                    {/* Expense Column */}
                    <div className="space-y-3">
                      {txs.filter(t => t.type === 'expense').map(t => (
                        <TransactionCard key={t.id} transaction={t} onClick={() => handleEditTransaction(t)} />
                      ))}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>

      <TransactionModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        defaultDate={selectedDate}
        transaction={editingTransaction}
      />
    </div>
  );
}

function TransactionCard({ transaction, onClick }: { transaction: Transaction, onClick: () => void }) {
  const isIncome = transaction.type === 'income';
  
  return (
    <motion.div 
      initial={{ opacity: 0, x: -10 }}
      whileInView={{ opacity: 1, x: 0 }}
      onClick={onClick}
      className={cn(
        "group relative p-4 rounded-xl border transition-all duration-200 cursor-pointer hover:shadow-lg active:scale-95",
        isIncome 
          ? "bg-[hsl(var(--income))/8] hover:bg-[hsl(var(--income))/12] border-[hsl(var(--income))/20]" 
          : "bg-white dark:bg-card border-border/50 hover:border-[hsl(var(--expense))/50] hover:shadow-xl"
      )}
    >
      <div className="flex justify-between items-start mb-2">
        <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
          {transaction.category}
        </span>
        <span className={cn(
          "font-mono font-bold text-sm",
          isIncome ? "text-[hsl(var(--income))]" : "text-[hsl(var(--expense))]"
        )}>
          {isIncome ? "+" : ""}{formatCurrency(transaction.amount)}
        </span>
      </div>
      
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground truncate max-w-[80%]">
          {transaction.description || "Без описания"}
        </p>
        
        {transaction.isOptional && (
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="w-2 h-2 rounded-full bg-[hsl(var(--optional))] flex-shrink-0" />
            </TooltipTrigger>
            <TooltipContent>Необязательная трата</TooltipContent>
          </Tooltip>
        )}
      </div>
    </motion.div>
  );
}
