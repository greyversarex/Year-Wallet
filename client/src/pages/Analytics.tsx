import { useTransactions } from "@/hooks/use-transactions";
import { Navigation } from "@/components/Navigation";
import { formatCurrency } from "@/lib/utils";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { ArrowLeft, AlertCircle, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";

export default function Analytics() {
  const { data: transactions, isLoading } = useTransactions();

  if (isLoading) return null;

  const expenses = transactions?.filter(t => t.type === 'expense') || [];
  const income = transactions?.filter(t => t.type === 'income') || [];
  
  const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0);
  const totalIncome = income.reduce((sum, t) => sum + t.amount, 0);
  
  const categoryData = Object.entries(
    expenses.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }))
   .sort((a, b) => b.value - a.value);

  const optionalSpending = expenses
    .filter(t => t.isOptional)
    .reduce((sum, t) => sum + t.amount, 0);
    
  const essentialSpending = totalExpense - optionalSpending;
  
  const needVsWantData = [
    { name: "Обычные", value: essentialSpending, color: "#2563eb" },
    { name: "Необязательные", value: optionalSpending, color: "#ff7b54" },
  ];

  const COLORS = [
    "#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#6366f1", "#14b8a6"
  ];

  const optionalPercent = totalExpense > 0 ? ((optionalSpending / totalExpense) * 100).toFixed(1) : "0";

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/20 p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        
        <motion.header 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
             <Link href="/">
               <a className="p-2.5 bg-white dark:bg-card rounded-xl shadow-lg border border-border/50 hover:bg-muted dark:hover:bg-card/80 transition-all hover:scale-105">
                 <ArrowLeft className="w-5 h-5" />
               </a>
             </Link>
             <div className="flex items-center gap-2">
               <h1 className="text-4xl font-display font-bold">Аналитика</h1>
               <TrendingUp className="w-8 h-8 text-[hsl(var(--income))]" />
             </div>
          </div>
          <Navigation />
        </motion.header>

        {/* Analytics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Need vs Want */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white dark:bg-card rounded-2xl p-8 border border-border/50 shadow-lg hover:shadow-xl transition-all"
          >
            <h2 className="text-2xl font-bold font-display mb-6">Обычные vs Необязательные</h2>
            <div className="flex flex-col sm:flex-row gap-8 items-center">
              <div className="w-full h-[280px] flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={needVsWantData}
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={3}
                      dataKey="value"
                      label={({ name, value, cx, cy, midAngle, outerRadius }) => {
                        const RADIAN = Math.PI / 180;
                        const radius = outerRadius + 30;
                        const x = cx + radius * Math.cos(-midAngle * RADIAN);
                        const y = cy + radius * Math.sin(-midAngle * RADIAN);
                        return (
                          <text
                            x={x}
                            y={y}
                            fill="hsl(var(--foreground))"
                            textAnchor={x > cx ? 'start' : 'end'}
                            dominantBaseline="central"
                            fontSize={14}
                            fontWeight={600}
                          >
                            {name}: {formatCurrency(value)}
                          </text>
                        );
                      }}
                      labelLine={{
                        stroke: 'hsl(var(--muted-foreground))',
                        strokeWidth: 1,
                      }}
                    >
                      {needVsWantData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', backgroundColor: 'hsl(var(--card))' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              
              <div className="space-y-6 w-full sm:w-auto">
                 <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 p-4 rounded-xl">
                   <div className="text-sm text-blue-600 dark:text-blue-300 mb-1 font-medium">Обычные расходы</div>
                   <div className="text-2xl font-bold text-blue-700 dark:text-blue-200">
                     {formatCurrency(essentialSpending)}
                   </div>
                   <div className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                     {totalExpense > 0 ? `${((essentialSpending / totalExpense) * 100).toFixed(0)}% расходов` : '0%'}
                   </div>
                 </div>
                 
                 <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900 p-4 rounded-xl">
                   <div className="text-sm text-orange-600 dark:text-orange-300 mb-1 font-medium">Необязательные расходы</div>
                   <div className="text-2xl font-bold text-orange-600 dark:text-orange-200">
                     {formatCurrency(optionalSpending)}
                   </div>
                   <div className="text-xs text-orange-600 dark:text-orange-300 mt-1">
                     {optionalPercent}% расходов
                   </div>
                 </div>
                 
                 <div className="p-4 bg-[hsl(var(--optional))/8] border border-[hsl(var(--optional))/30] rounded-xl flex gap-3 items-start">
                   <AlertCircle className="w-5 h-5 text-[hsl(var(--optional))] flex-shrink-0 mt-0.5" />
                   <p className="text-sm text-foreground/80 leading-relaxed">
                     <strong>{optionalPercent}%</strong> ваших расходов - необязательные. Сокращение на 20% сэкономит <strong>{formatCurrency(optionalSpending * 0.2)}</strong> в месяц.
                   </p>
                 </div>
              </div>
            </div>
          </motion.div>

          {/* Spending by Category */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white dark:bg-card rounded-2xl p-8 border border-border/50 shadow-lg hover:shadow-xl transition-all"
          >
            <h2 className="text-2xl font-bold font-display mb-6">Расходы по категориям</h2>
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData.slice(0, 6)} layout="vertical" margin={{ left: 60, right: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.2} stroke="hsl(var(--border))" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    width={140}
                    tick={{ fontSize: 16, fill: 'hsl(var(--foreground))', fontWeight: 500 }}
                  />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', backgroundColor: 'hsl(var(--card))' }}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={36}>
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        </div>

      </div>
    </div>
  );
}
