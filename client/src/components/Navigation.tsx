import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { LayoutDashboard, PieChart } from "lucide-react";

export function Navigation() {
  const [location] = useLocation();

  const links = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/analytics", label: "Analytics", icon: PieChart },
  ];

  return (
    <nav className="flex items-center gap-1 bg-muted/50 p-1 rounded-xl">
      {links.map((link) => {
        const Icon = link.icon;
        const isActive = location === link.href;
        
        return (
          <Link 
            key={link.href} 
            href={link.href}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
              isActive 
                ? "bg-white shadow-sm text-foreground" 
                : "text-muted-foreground hover:text-foreground hover:bg-white/50"
            )}
          >
            <Icon className="w-4 h-4" />
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
