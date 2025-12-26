import { useState } from "react";
import { useLocation } from "wouter";
import { useTransactions } from "@/hooks/use-transactions";
import { BalanceWidget } from "@/components/BalanceWidget";
import { Navigation } from "@/components/Navigation";
import { MONTHS, formatCurrency } from "@/lib/utils";
import { ChevronLeft, ChevronRight, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

export default function Home() {
  const [_, setLocation] = useLocation();
  const [year, setYear] = useState(new Date().getFullYear());
  const { data: transactions, isLoading } = useTransactions();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/20">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 rounded-full bg-muted mb-4"></div>
          <div className="h-4 w-32 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  // Aggregate data by month for the selected year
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

  return (
    <div className="min-h-screen bg-muted/20 p-4 sm:p-6 lg:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-display font-bold text-foreground">YearWallet</h1>
            <p className="text-muted-foreground">Manage your finances with clarity.</p>
          </div>
          
          <div className="flex items-center gap-4 bg-white p-2 rounded-2xl shadow-sm border border-border/50">
             <button 
               onClick={() => setYear(y => y - 1)}
               className="p-2 hover:bg-muted rounded-xl transition-colors"
             >
               <ChevronLeft className="w-5 h-5 text-muted-foreground" />
             </button>
             <span className="text-xl font-bold font-mono px-4">{year}</span>
             <button 
               onClick={() => setYear(y => y + 1)}
               className="p-2 hover:bg-muted rounded-xl transition-colors"
             >
               <ChevronRight className="w-5 h-5 text-muted-foreground" />
             </button>
          </div>

          <Navigation />
        </header>

        {/* Top Widget Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <BalanceWidget />
          </div>
          <div className="lg:col-span-2 bg-gradient-to-br from-primary to-primary/90 text-primary-foreground rounded-2xl p-8 shadow-lg flex flex-col justify-center relative overflow-hidden">
            {/* Abstract Decorative Circles */}
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-white/5 rounded-full blur-3xl" />
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full blur-2xl" />
            
            <div className="relative z-10">
              <h2 className="text-2xl font-display font-bold mb-2">Financial Health</h2>
              <p className="text-white/70 max-w-lg mb-6 leading-relaxed">
                Your annual overview shows your cash flow trends. 
                Keep your expenses lower than your income to grow your savings.
              </p>
              
              <div className="flex gap-8">
                <div>
                  <div className="text-sm text-white/60 mb-1">YTD Income</div>
                  <div className="text-3xl font-bold font-mono text-[hsl(var(--income))] drop-shadow-sm">
                    {formatCurrency(monthlyData.reduce((acc, m) => acc + m.income, 0))}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-white/60 mb-1">YTD Expenses</div>
                  <div className="text-3xl font-bold font-mono text-[hsl(var(--expense))] drop-shadow-sm">
                    {formatCurrency(monthlyData.reduce((acc, m) => acc + m.expense, 0))}
                  </div>
                </div>
              </div>
            </div>
          </div>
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
              className="group cursor-pointer bg-card hover:bg-white hover:-translate-y-1 transition-all duration-300 rounded-2xl border border-border/50 hover:border-primary/20 shadow-sm hover:shadow-xl p-6 relative overflow-hidden"
            >
              <div className="flex justify-between items-start mb-6">
                <h3 className="text-xl font-bold font-display text-foreground group-hover:text-primary transition-colors">
                  {month.name}
                </h3>
                <div className={cn(
                  "px-2.5 py-1 rounded-full text-xs font-bold",
                  month.delta >= 0 
                    ? "bg-[hsl(var(--income))/10] text-[hsl(var(--income))]" 
                    : "bg-[hsl(var(--expense))/10] text-[hsl(var(--expense))]"
                )}>
                  {month.delta >= 0 ? "+" : ""}{formatCurrency(month.delta)}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <TrendingUp className="w-4 h-4 text-[hsl(var(--income))]" />
                    <span>Income</span>
                  </div>
                  <span className="font-mono font-medium">{formatCurrency(month.income)}</span>
                </div>
                <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[hsl(var(--income))]" 
                    style={{ width: `${Math.min((month.income / 1000000) * 100, 100)}%` }} 
                  />
                </div>

                <div className="flex items-center justify-between text-sm mt-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <TrendingDown className="w-4 h-4 text-[hsl(var(--expense))]" />
                    <span>Expense</span>
                  </div>
                  <span className="font-mono font-medium">{formatCurrency(month.expense)}</span>
                </div>
                <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[hsl(var(--expense))]" 
                    style={{ width: `${Math.min((month.expense / 1000000) * 100, 100)}%` }} 
                  />
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
