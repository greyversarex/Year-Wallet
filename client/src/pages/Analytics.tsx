import { useTransactions } from "@/hooks/use-transactions";
import { Navigation } from "@/components/Navigation";
import { formatCurrency } from "@/lib/utils";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { ArrowLeft, AlertCircle } from "lucide-react";
import { Link } from "wouter";

export default function Analytics() {
  const { data: transactions, isLoading } = useTransactions();

  if (isLoading) return null;

  const expenses = transactions?.filter(t => t.type === 'expense') || [];
  const income = transactions?.filter(t => t.type === 'income') || [];
  
  const totalExpense = expenses.reduce((sum, t) => sum + t.amount, 0);
  const totalIncome = income.reduce((sum, t) => sum + t.amount, 0);
  
  // Category Breakdown
  const categoryData = Object.entries(
    expenses.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }))
   .sort((a, b) => b.value - a.value);

  // Optional vs Essential
  const optionalSpending = expenses
    .filter(t => t.isOptional)
    .reduce((sum, t) => sum + t.amount, 0);
    
  const essentialSpending = totalExpense - optionalSpending;
  
  const needVsWantData = [
    { name: "Essential", value: essentialSpending, color: "hsl(220 15% 20%)" }, // Primary
    { name: "Optional", value: optionalSpending, color: "hsl(35 90% 50%)" },   // Orange
  ];

  const COLORS = [
    "#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#6366f1", "#14b8a6"
  ];

  return (
    <div className="min-h-screen bg-muted/20 p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-4">
             <Link href="/">
               <a className="p-2 bg-white rounded-xl shadow-sm border border-border/50 hover:bg-muted transition-colors">
                 <ArrowLeft className="w-5 h-5" />
               </a>
             </Link>
             <h1 className="text-3xl font-display font-bold">Analytics</h1>
          </div>
          <Navigation />
        </header>

        {/* Reasonableness Card */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-card rounded-3xl p-8 border border-border/50 shadow-sm">
            <h2 className="text-xl font-bold font-display mb-6">Need vs. Want</h2>
            <div className="flex flex-col sm:flex-row gap-8 items-center">
              <div className="w-full h-[250px]">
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
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              
              <div className="space-y-4 w-full sm:w-auto">
                 <div>
                   <div className="text-sm text-muted-foreground mb-1">Total Optional Spending</div>
                   <div className="text-2xl font-bold text-[hsl(var(--optional))]">
                     {formatCurrency(optionalSpending)}
                   </div>
                   <div className="text-xs text-muted-foreground">
                     {((optionalSpending / totalExpense) * 100).toFixed(1)}% of total expenses
                   </div>
                 </div>
                 
                 <div className="p-4 bg-[hsl(var(--optional))/10] rounded-xl flex gap-3 items-start">
                   <AlertCircle className="w-5 h-5 text-[hsl(var(--optional))] flex-shrink-0 mt-0.5" />
                   <p className="text-sm text-foreground/80 leading-relaxed">
                     You spent <strong>{((optionalSpending / totalExpense) * 100).toFixed(0)}%</strong> on optional items. 
                     Reducing this could save you <strong>{formatCurrency(optionalSpending * 0.2)}</strong> next month.
                   </p>
                 </div>
              </div>
            </div>
          </div>

          <div className="bg-card rounded-3xl p-8 border border-border/50 shadow-sm">
            <h2 className="text-xl font-bold font-display mb-6">Spending by Category</h2>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData.slice(0, 6)} layout="vertical" margin={{ left: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.3} />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    width={100}
                    tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={32}>
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
