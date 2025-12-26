import { useState, useMemo } from "react";
import { useRoute, useLocation } from "wouter";
import { useTransactions } from "@/hooks/use-transactions";
import { TransactionModal } from "@/components/TransactionModal";
import { formatCurrency, MONTHS } from "@/lib/utils";
import { ArrowLeft, Calendar, Plus, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format, getDaysInMonth, set } from "date-fns";
import { cn } from "@/lib/utils";
import { type Transaction } from "@shared/schema";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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

  // Filter transactions for this month
  const monthTransactions = useMemo(() => {
    if (!allTransactions) return [];
    return allTransactions.filter(t => {
      const d = new Date(t.date);
      return d.getFullYear() === year && d.getMonth() === monthIndex;
    });
  }, [allTransactions, year, monthIndex]);

  // Group by day for the timeline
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

  return (
    <div className="min-h-screen bg-muted/20 flex flex-col h-screen overflow-hidden">
      {/* Header */}
      <div className="bg-background border-b border-border p-4 sm:px-8 shadow-sm z-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setLocation("/")}
              className="hover:bg-muted rounded-xl"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-display font-bold flex items-center gap-2">
                {monthName} <span className="text-muted-foreground font-normal">{year}</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-6">
             <div className="hidden sm:block text-right">
               <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Net Flow</div>
               <div className={cn(
                 "text-lg font-mono font-bold",
                 (totalIncome - totalExpense) >= 0 ? "text-[hsl(var(--income))]" : "text-[hsl(var(--expense))]"
               )}>
                 {formatCurrency(totalIncome - totalExpense)}
               </div>
             </div>
             <Button onClick={() => handleAddTransaction()} className="rounded-xl shadow-lg shadow-primary/20">
               <Plus className="w-4 h-4 mr-2" />
               Add Entry
             </Button>
          </div>
        </div>
      </div>

      {/* Main Content - Two Column Layout */}
      <div className="flex-1 flex overflow-hidden max-w-7xl mx-auto w-full">
        
        {/* Timeline Sidebar (Scrollable) */}
        <div className="w-20 sm:w-24 bg-background border-r border-border overflow-y-auto custom-scrollbar flex-shrink-0">
          {days.map(day => {
            const hasData = transactionsByDay.has(day);
            const date = new Date(year, monthIndex, day);
            const isToday = new Date().toDateString() === date.toDateString();
            
            return (
              <div 
                key={day}
                onClick={() => document.getElementById(`day-${day}`)?.scrollIntoView({ behavior: 'smooth' })}
                className={cn(
                  "h-20 flex flex-col items-center justify-center border-b border-border/40 cursor-pointer transition-colors hover:bg-muted/50 relative",
                  isToday && "bg-primary/5"
                )}
              >
                <span className="text-xs text-muted-foreground font-medium">{format(date, 'EEE')}</span>
                <span className={cn(
                  "text-lg font-bold font-mono",
                  isToday ? "text-primary" : "text-foreground"
                )}>
                  {day}
                </span>
                {hasData && (
                  <div className="absolute bottom-2 flex gap-1">
                    <div className="w-1 h-1 rounded-full bg-[hsl(var(--income))]" />
                    <div className="w-1 h-1 rounded-full bg-[hsl(var(--expense))]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Transaction Area (Scrollable) */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-8">
          <div className="space-y-12 pb-20">
            {days.map(day => {
              const txs = transactionsByDay.get(day) || [];
              if (txs.length === 0) {
                return (
                  <div id={`day-${day}`} key={day} className="group flex gap-4 opacity-40 hover:opacity-100 transition-opacity">
                    <div className="w-16 flex-shrink-0 pt-2 text-right">
                       <span className="text-sm font-mono text-muted-foreground">{format(new Date(year, monthIndex, day), 'MMM dd')}</span>
                    </div>
                    <div className="flex-1 border-t border-dashed border-border mt-4 flex items-center">
                       <Button 
                         variant="ghost" 
                         size="sm" 
                         className="opacity-0 group-hover:opacity-100 -ml-4 mt-2 text-xs text-muted-foreground hover:text-primary"
                         onClick={() => handleAddTransaction(day)}
                       >
                         <Plus className="w-3 h-3 mr-1" /> Add
                       </Button>
                    </div>
                  </div>
                );
              }

              return (
                <div id={`day-${day}`} key={day} className="flex gap-4 sm:gap-8">
                  {/* Date Column */}
                  <div className="w-16 sm:w-20 flex-shrink-0 pt-2 text-right">
                    <div className="text-2xl font-display font-bold text-foreground">{day}</div>
                    <div className="text-xs text-muted-foreground font-medium uppercase">{format(new Date(year, monthIndex, day), 'EEE')}</div>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="mt-2 h-6 text-xs px-2 hover:bg-primary/10 hover:text-primary"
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
                </div>
              );
            })}
          </div>
        </div>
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
    <div 
      onClick={onClick}
      className={cn(
        "group relative p-4 rounded-xl border border-transparent transition-all duration-200 cursor-pointer hover:shadow-md",
        isIncome 
          ? "bg-[hsl(var(--income))/5] hover:border-[hsl(var(--income))/30]" 
          : "bg-white border-border/50 hover:border-[hsl(var(--expense))/30]"
      )}
    >
      <div className="flex justify-between items-start mb-1">
        <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
          {transaction.category}
        </span>
        <span className={cn(
          "font-mono font-bold",
          isIncome ? "text-[hsl(var(--income))]" : "text-[hsl(var(--expense))]"
        )}>
          {isIncome ? "+" : ""}{formatCurrency(transaction.amount)}
        </span>
      </div>
      
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground truncate max-w-[80%]">
          {transaction.description || "No description"}
        </p>
        
        {transaction.isOptional && (
          <Tooltip>
            <TooltipTrigger>
              <div className="w-2 h-2 rounded-full bg-[hsl(var(--optional))]" />
            </TooltipTrigger>
            <TooltipContent>Optional Spending</TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
}
