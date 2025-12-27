import { useState, useMemo } from "react";
import { useRoute, useLocation } from "wouter";
import { useTransactions } from "@/hooks/use-transactions";
import { TransactionModal } from "@/components/TransactionModal";
import { formatCurrency, MONTHS } from "@/lib/utils";
import { ArrowLeft, Plus, PieChart as PieChartIcon, List, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format, getDaysInMonth } from "date-fns";
import { cn } from "@/lib/utils";
import { type Transaction } from "@shared/schema";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { motion, AnimatePresence } from "framer-motion";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

const COLORS = [
  "#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#6366f1", "#14b8a6"
];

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
  const [viewMode, setViewMode] = useState<'transactions' | 'analytics'>('transactions');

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

  // Analytics Calculations
  const expenses = useMemo(() => monthTransactions.filter(t => t.type === 'expense'), [monthTransactions]);
  const income = useMemo(() => monthTransactions.filter(t => t.type === 'income'), [monthTransactions]);
  
  const totalExpense = useMemo(() => expenses.reduce((sum, t) => sum + t.amount, 0), [expenses]);
  const totalIncome = useMemo(() => income.reduce((sum, t) => sum + t.amount, 0), [income]);
  
  const categoryData = useMemo(() => {
    return Object.entries(
      expenses.reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
      }, {} as Record<string, number>)
    ).map(([name, value]) => ({ name, value }))
     .sort((a, b) => b.value - a.value);
  }, [expenses]);

  const optionalSpending = useMemo(() => expenses
    .filter(t => t.isOptional)
    .reduce((sum, t) => sum + t.amount, 0), [expenses]);
    
  const essentialSpending = totalExpense - optionalSpending;
  
  const needVsWantData = useMemo(() => [
    { name: "Необходимое", value: essentialSpending, color: "#2563eb" },
    { name: "Необязательное", value: optionalSpending, color: "#ff7b54" },
  ], [essentialSpending, optionalSpending]);

  const optionalPercent = totalExpense > 0 ? (optionalSpending / totalExpense) * 100 : 0;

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

          <div className="flex items-center gap-4">
             {/* View Mode Toggle */}
             <div className="bg-muted p-1 rounded-xl flex gap-1">
               <Button
                 variant={viewMode === 'transactions' ? 'default' : 'ghost'}
                 size="sm"
                 onClick={() => setViewMode('transactions')}
                 className="rounded-lg h-8 px-3"
               >
                 <List className="w-4 h-4 mr-2" />
                 Траты
               </Button>
               <Button
                 variant={viewMode === 'analytics' ? 'default' : 'ghost'}
                 size="sm"
                 onClick={() => setViewMode('analytics')}
                 className="rounded-lg h-8 px-3"
               >
                 <PieChartIcon className="w-4 h-4 mr-2" />
                 Анализ
               </Button>
             </div>

             <div className="hidden sm:block text-right bg-white dark:bg-card px-4 py-2 rounded-xl border border-border/50">
               <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Баланс</div>
               <div className={cn(
                 "text-lg font-mono font-bold leading-none mt-1",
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
        <AnimatePresence mode="wait">
          {viewMode === 'transactions' ? (
            <motion.div 
              key="transactions"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex w-full overflow-hidden"
            >
              {/* Timeline Sidebar */}
              <div className="w-20 sm:w-24 bg-gradient-to-b from-white to-muted/30 dark:from-card dark:to-card/50 border-r border-border shadow-inner overflow-y-auto custom-scrollbar flex-shrink-0">
                {days.map(day => {
                  const hasData = transactionsByDay.has(day);
                  const date = new Date(year, monthIndex, day);
                  const isToday = new Date().toDateString() === date.toDateString();
                  
                  return (
                    <div 
                      key={day}
                      onClick={() => document.getElementById(`day-${day}`)?.scrollIntoView({ behavior: 'smooth' })}
                      className={cn(
                        "h-24 flex flex-col items-center justify-center border-b border-border/60 cursor-pointer transition-all hover:bg-primary/5 group relative",
                        isToday ? "bg-primary/10 border-r-4 border-r-primary" : "bg-transparent"
                      )}
                    >
                      <span className={cn(
                        "text-[10px] uppercase font-bold tracking-tighter mb-1 transition-colors",
                        isToday ? "text-primary" : "text-muted-foreground/60 group-hover:text-muted-foreground"
                      )}>
                        {ru[format(date, 'EEE') as keyof typeof ru] || format(date, 'EEE')}
                      </span>
                      <span className={cn(
                        "text-2xl font-display font-black transition-all",
                        isToday ? "text-primary scale-110" : "text-foreground/40 group-hover:text-foreground"
                      )}>
                        {day}
                      </span>
                      {hasData && (
                        <div className="mt-2 flex gap-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--income))] shadow-[0_0_8px_rgba(var(--income-rgb),0.5)]" />
                          <div className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--expense))] shadow-[0_0_8px_rgba(var(--expense-rgb),0.5)]" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Transaction Area */}
              <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-8 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent">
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

                        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-3">
                            {txs.filter(t => t.type === 'income').map(t => (
                              <TransactionCard key={t.id} transaction={t} onClick={() => handleEditTransaction(t)} />
                            ))}
                          </div>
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
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="analytics"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-8 bg-gradient-to-b from-transparent to-primary/5"
            >
              <div className="max-w-5xl mx-auto space-y-8 pb-20">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Needs vs Wants Card */}
                  <div className="bg-white dark:bg-card rounded-2xl p-6 border border-border/50 shadow-lg">
                    <h2 className="text-xl font-bold font-display mb-6">Необходимое vs Желаемое</h2>
                    <div className="flex flex-col gap-6">
                      <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={needVsWantData}
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={5}
                              dataKey="value"
                            >
                              {needVsWantData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <RechartsTooltip 
                              formatter={(value: number) => formatCurrency(value)}
                              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', backgroundColor: 'hsl(var(--card))' }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-xl">
                          <div className="text-[10px] text-blue-600 dark:text-blue-300 uppercase font-bold">Необходимое</div>
                          <div className="text-lg font-bold text-blue-700 dark:text-blue-200">{formatCurrency(essentialSpending)}</div>
                        </div>
                        <div className="p-3 bg-orange-50 dark:bg-orange-950/30 rounded-xl">
                          <div className="text-[10px] text-orange-600 dark:text-orange-300 uppercase font-bold">Желаемое</div>
                          <div className="text-lg font-bold text-orange-600 dark:text-orange-200">{formatCurrency(optionalSpending)}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Categories Card */}
                  <div className="bg-white dark:bg-card rounded-2xl p-6 border border-border/50 shadow-lg">
                    <h2 className="text-xl font-bold font-display mb-6">Траты по категориям</h2>
                    <div className="h-[280px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={categoryData.slice(0, 5)} layout="vertical" margin={{ left: 80, right: 10 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.1} />
                          <XAxis type="number" hide />
                          <YAxis 
                            dataKey="name" 
                            type="category" 
                            axisLine={false} 
                            tickLine={false} 
                            width={70}
                            tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                          />
                          <RechartsTooltip 
                            cursor={{ fill: 'transparent' }}
                            formatter={(value: number) => formatCurrency(value)}
                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', backgroundColor: 'hsl(var(--card))' }}
                          />
                          <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={24}>
                            {categoryData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Summary Box */}
                <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-2xl p-8 border border-primary/20">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
                    <div>
                      <div className="text-xs text-muted-foreground font-bold uppercase tracking-wider mb-2">Общий доход</div>
                      <div className="text-2xl font-bold text-[hsl(var(--income))]">{formatCurrency(totalIncome)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground font-bold uppercase tracking-wider mb-2">Общие расходы</div>
                      <div className="text-2xl font-bold text-[hsl(var(--expense))]">{formatCurrency(totalExpense)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground font-bold uppercase tracking-wider mb-2">Чистая прибыль</div>
                      <div className={cn(
                        "text-2xl font-bold",
                        (totalIncome - totalExpense) >= 0 ? "text-[hsl(var(--income))]" : "text-[hsl(var(--expense))]"
                      )}>{formatCurrency(totalIncome - totalExpense)}</div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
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
      initial={{ opacity: 0, scale: 0.98 }}
      whileInView={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -2 }}
      onClick={onClick}
      className={cn(
        "group relative p-4 rounded-2xl border transition-all duration-300 cursor-pointer overflow-hidden",
        isIncome 
          ? "bg-gradient-to-br from-[hsl(var(--income))/10] to-[hsl(var(--income))/5] border-[hsl(var(--income))/20] hover:border-[hsl(var(--income))/40] hover:shadow-[0_8px_30px_rgb(var(--income-rgb),0.12)]" 
          : "bg-white dark:bg-card border-border/40 hover:border-primary/30 hover:shadow-xl dark:shadow-2xl/20"
      )}
    >
      <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-primary/5 to-transparent rounded-bl-[100px] -mr-12 -mt-12 transition-transform group-hover:scale-110" />
      
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-3">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground/70">
              {transaction.category}
            </span>
            <h4 className="font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
              {transaction.description || "Без описания"}
            </h4>
          </div>
          <div className="text-right">
            <div className={cn(
              "text-lg font-mono font-bold tracking-tighter",
              isIncome ? "text-[hsl(var(--income))]" : "text-[hsl(var(--expense))]"
            )}>
              {isIncome ? "+" : "-"}{formatCurrency(transaction.amount)}
            </div>
          </div>
        </div>
        
        <div className="flex items-center justify-between mt-4">
          <div className="flex gap-1.5">
            {transaction.isOptional && (
              <Badge variant="outline" className="text-[9px] h-5 bg-[hsl(var(--optional))/10] text-[hsl(var(--optional))] border-[hsl(var(--optional))/20] px-2">
                Необязательно
              </Badge>
            )}
            <Badge variant="outline" className="text-[9px] h-5 bg-muted/30 text-muted-foreground border-border/50 px-2">
              {format(new Date(transaction.date), 'HH:mm')}
            </Badge>
          </div>
          
          <div className={cn(
            "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
            isIncome ? "bg-[hsl(var(--income))/10] text-[hsl(var(--income))]" : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
          )}>
            <ChevronRight className="w-4 h-4" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
