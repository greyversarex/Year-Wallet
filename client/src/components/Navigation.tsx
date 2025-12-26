import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { LayoutDashboard, PieChart } from "lucide-react";
import { motion } from "framer-motion";

export function Navigation() {
  const [location] = useLocation();

  const links = [
    { href: "/", label: "Дашборд", icon: LayoutDashboard },
    { href: "/analytics", label: "Аналитика", icon: PieChart },
  ];

  return (
    <motion.nav 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex items-center gap-1 bg-white dark:bg-card/50 p-1.5 rounded-xl shadow-lg border border-border/50 backdrop-blur-sm"
    >
      {links.map((link) => {
        const Icon = link.icon;
        const isActive = location === link.href;
        
        return (
          <Link 
            key={link.href} 
            href={link.href}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer",
              isActive 
                ? "bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg" 
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
            )}
          >
            <Icon className="w-4 h-4" />
            {link.label}
          </Link>
        );
      })}
    </motion.nav>
  );
}
