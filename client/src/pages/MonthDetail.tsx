import { useState, useMemo } from "react";
import { useRoute, useLocation } from "wouter";
import { useTransactions } from "@/hooks/use-transactions";
import { useTasks, useUpdateTask } from "@/hooks/use-tasks";
import { TransactionModal } from "@/components/TransactionModal";
import { TaskModal } from "@/components/TaskModal";
import { formatCurrency, MONTHS } from "@/lib/utils";
import { ArrowLeft, Plus, PieChart as PieChartIcon, List, ChevronRight, CheckSquare, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { format, getDaysInMonth } from "date-fns";
import { cn } from "@/lib/utils";
import { type Transaction, type Task } from "@shared/schema";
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
  const { data: allTasks } = useTasks();
  const updateTaskMutation = useUpdateTask();
  
  const [mainTab, setMainTab] = useState<'tasks' | 'finance'>('tasks');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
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

  const monthTasks = useMemo(() => {
    if (!allTasks) return [];
    return allTasks.filter(t => {
      const d = new Date(t.date);
      return d.getFullYear() === year && d.getMonth() === monthIndex;
    });
  }, [allTasks, year, monthIndex]);

  const tasksByDay = useMemo(() => {
    const map = new Map<number, Task[]>();
    monthTasks.forEach(t => {
      const day = new Date(t.date).getDate();
      const list = map.get(day) || [];
      list.push(t);
      map.set(day, list);
    });
    return map;
  }, [monthTasks]);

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

  const handleAddTask = (day?: number) => {
    const date = day 
      ? new Date(year, monthIndex, day)
      : new Date(year, monthIndex, 1);
    setSelectedDate(date);
    setEditingTask(null);
    setIsTaskModalOpen(true);
  };

  const handleEditTask = (t: Task) => {
    setEditingTask(t);
    setSelectedDate(new Date(t.date));
    setIsTaskModalOpen(true);
  };

  const handleToggleTask = (task: Task) => {
    updateTaskMutation.mutate({ id: task.id, completed: !task.completed });
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex flex-col h-screen overflow-hidden">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/80 backdrop-blur-md border-b border-border/50 p-4 sm:px-8 z-10"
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
             {/* Main Tab Toggle - Tasks/Finance */}
             <div className="bg-muted p-1 rounded-xl flex gap-1">
               <Button
                 variant={mainTab === 'tasks' ? 'default' : 'ghost'}
                 size="sm"
                 onClick={() => setMainTab('tasks')}
                 className="rounded-lg"
                 data-testid="button-tab-tasks"
               >
                 <CheckSquare className="w-4 h-4 mr-2" />
                 Задачи
               </Button>
               <Button
                 variant={mainTab === 'finance' ? 'default' : 'ghost'}
                 size="sm"
                 onClick={() => setMainTab('finance')}
                 className="rounded-lg"
                 data-testid="button-tab-finance"
               >
                 <Wallet className="w-4 h-4 mr-2" />
                 Финансы
               </Button>
             </div>

             {/* Finance sub-tabs - only show when on finance tab */}
             {mainTab === 'finance' && (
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
             )}

          {mainTab === 'finance' && (
            <div className="hidden sm:block text-right bg-white dark:bg-card px-4 py-2 rounded-xl border border-border">
              <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Баланс</div>
              <div className={cn(
                "text-lg font-mono font-bold leading-none mt-1",
                (totalIncome - totalExpense) >= 0 ? "text-[hsl(var(--income))]" : "text-[hsl(var(--expense))]"
              )}>
                {formatCurrency(totalIncome - totalExpense)}
              </div>
            </div>
          )}
             
             <Button 
               onClick={() => mainTab === 'tasks' ? handleAddTask() : handleAddTransaction()} 
               className="rounded-xl shadow-lg"
               data-testid="button-add-item"
             >
               <Plus className="w-4 h-4 mr-2" />
               Добавить
             </Button>
          </div>
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden max-w-7xl mx-auto w-full bg-gradient-to-br from-[#f8f9fa] via-[#f1f3f5] to-[#e9ecef] shadow-2xl">
        <AnimatePresence mode="wait">
          {mainTab === 'tasks' ? (
            <motion.div 
              key="tasks"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 overflow-y-auto custom-scrollbar"
            >
              <div className="flex w-full min-h-full">
                <div className="w-full flex flex-col">
                  {days.map(day => {
                    const dayTasks = tasksByDay.get(day) || [];
                    const date = new Date(year, monthIndex, day);
                    const isToday = new Date().toDateString() === date.toDateString();
                    
                    return (
                      <div 
                        key={day} 
                        className={cn(
                          "flex group border-b border-black/[0.03] transition-colors min-h-[80px]",
                          isToday ? "bg-primary/5" : "hover:bg-white/40"
                        )}
                      >
                        <div className={cn(
                          "w-20 sm:w-28 flex-shrink-0 flex flex-col items-center justify-center border-r border-black/[0.03] relative",
                          isToday ? "border-r-primary border-r-4 bg-white/60" : "bg-white/20"
                        )}>
                          <span className={cn(
                            "text-[10px] uppercase font-bold tracking-tighter mb-1",
                            isToday ? "text-primary" : "text-muted-foreground/60"
                          )}>
                            {ru[format(date, 'EEE') as keyof typeof ru] || format(date, 'EEE')}
                          </span>
                          <span className={cn(
                            "text-3xl font-display font-black",
                            isToday ? "text-primary" : "text-foreground"
                          )}>
                            {day}
                          </span>
                          
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 scale-75"
                            onClick={() => handleAddTask(day)}
                            data-testid={`button-add-task-day-${day}`}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>

                        <div className="flex-1 p-4 sm:p-6">
                          {dayTasks.length === 0 ? (
                            <div className="h-full flex items-center">
                              <span className="text-xs text-muted-foreground/40 font-medium italic">Нет задач</span>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {dayTasks.map(task => (
                                <div 
                                  key={task.id} 
                                  className={cn(
                                    "flex items-center gap-3 p-3 rounded-xl border cursor-pointer hover-elevate",
                                    task.completed 
                                      ? "bg-muted/50 border-muted" 
                                      : "bg-white border-border/50"
                                  )}
                                  data-testid={`task-item-${task.id}`}
                                >
                                  <Checkbox 
                                    checked={task.completed ?? false}
                                    onCheckedChange={() => handleToggleTask(task)}
                                    data-testid={`checkbox-task-${task.id}`}
                                  />
                                  <span 
                                    onClick={() => handleEditTask(task)}
                                    className={cn(
                                      "flex-1 text-base font-medium",
                                      task.completed ? "line-through text-muted-foreground" : "text-foreground"
                                    )}
                                  >
                                    {task.name}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          ) : viewMode === 'transactions' ? (
            <motion.div 
              key="transactions"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 overflow-y-auto custom-scrollbar"
            >
              <div className="flex w-full min-h-full">
                {/* Unified Day Column and Transactions */}
                <div className="w-full flex flex-col">
                  {days.map(day => {
                    const txs = transactionsByDay.get(day) || [];
                    const date = new Date(year, monthIndex, day);
                    const isToday = new Date().toDateString() === date.toDateString();
                    
                    return (
                      <div 
                        key={day} 
                        id={`day-${day}`}
                        className={cn(
                          "flex group border-b border-black/[0.03] transition-colors min-h-[100px]",
                          isToday ? "bg-primary/5" : "hover:bg-white/40"
                        )}
                      >
                        {/* Day Indicator - Left Fixed Side */}
                        <div className={cn(
                          "w-20 sm:w-28 flex-shrink-0 flex flex-col items-center justify-center border-r border-black/[0.03] relative",
                          isToday ? "border-r-primary border-r-4 bg-white/60" : "bg-white/20"
                        )}>
                          <span className={cn(
                            "text-[10px] uppercase font-bold tracking-tighter mb-1",
                            isToday ? "text-primary" : "text-muted-foreground/60"
                          )}>
                            {ru[format(date, 'EEE') as keyof typeof ru] || format(date, 'EEE')}
                          </span>
                          <span className={cn(
                            "text-3xl font-display font-black",
                            isToday ? "text-primary" : "text-foreground"
                          )}>
                            {day}
                          </span>
                          
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 h-6 w-6 text-muted-foreground hover:text-primary transition-all"
                            onClick={() => handleAddTransaction(day)}
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>

                        {/* Transaction Content - Right Side */}
                        <div className="flex-1 p-4 sm:p-6">
                          {txs.length === 0 ? (
                            <div className="h-full flex items-center">
                              <span className="text-xs text-muted-foreground/40 font-medium italic">Нет операций</span>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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
                          )}
                        </div>
                      </div>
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
                        <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-xl">
                          <div className="text-[10px] text-blue-700 dark:text-blue-300 uppercase font-bold">Необходимое</div>
                          <div className="text-lg font-bold text-blue-800 dark:text-blue-200">{formatCurrency(essentialSpending)}</div>
                        </div>
                        <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-xl">
                          <div className="text-[10px] text-orange-700 dark:text-orange-300 uppercase font-bold">Желаемое</div>
                          <div className="text-lg font-bold text-orange-700 dark:text-orange-200">{formatCurrency(optionalSpending)}</div>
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

      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        defaultDate={selectedDate}
        task={editingTask}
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
      whileHover={{ y: -4, scale: 1.01 }}
      onClick={onClick}
      className={cn(
        "group relative p-5 rounded-2xl border transition-all duration-300 cursor-pointer overflow-hidden",
        isIncome 
          ? "bg-gradient-to-br from-[#FFFDE7] via-[#FFF9C4] to-[#FFF59D] border-yellow-200/50 text-yellow-950 shadow-md hover:shadow-yellow-100/40" 
          : "bg-gradient-to-br from-rose-100 via-rose-200 to-rose-300 border-rose-300/50 text-rose-950 shadow-md hover:shadow-rose-200/40"
      )}
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-white/40 to-transparent rounded-bl-[100px] -mr-16 -mt-16 transition-transform group-hover:scale-125 group-hover:rotate-12" />
      
      <div className="relative z-10">
        <div className="flex justify-between items-start mb-4">
          <div className="space-y-1">
            <span className={cn(
              "text-sm uppercase font-black tracking-widest transition-colors",
              isIncome ? "text-yellow-800/70 group-hover:text-yellow-800" : "text-rose-800/70 group-hover:text-rose-800"
            )}>
              {transaction.category}
            </span>
            {transaction.description && (
              <h4 className="font-display font-bold text-lg leading-tight transition-colors">
                {transaction.description}
              </h4>
            )}
          </div>
          <div className="text-right">
            <div className={cn(
              "text-xl font-mono font-black tracking-tighter drop-shadow-sm",
              isIncome ? "text-emerald-700" : "text-rose-700"
            )}>
              {isIncome ? "+" : "-"}{formatCurrency(transaction.amount)}
            </div>
          </div>
        </div>
        
        <div className="flex items-center justify-between mt-6">
          <div className="flex gap-2">
            {transaction.isOptional && (
              <Badge variant="outline" className="text-[10px] font-bold h-6 bg-orange-400/20 text-orange-800 border-orange-400/30 px-2.5">
                Необязательно
              </Badge>
            )}
            <Badge variant="outline" className={cn(
              "text-[10px] font-bold h-6 px-2.5",
              isIncome ? "bg-white/40 text-yellow-900/60 border-yellow-900/10" : "bg-white/40 text-rose-900/60 border-rose-900/10"
            )}>
              {format(new Date(transaction.date), 'HH:mm')}
            </Badge>
          </div>
          
          <div className={cn(
            "w-9 h-9 rounded-xl flex items-center justify-center transition-all shadow-inner",
            isIncome 
              ? "bg-white/50 text-emerald-700 group-hover:bg-emerald-500 group-hover:text-white" 
              : "bg-white/50 text-rose-700 group-hover:bg-rose-500 group-hover:text-white"
          )}>
            <ChevronRight className="w-5 h-5" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
