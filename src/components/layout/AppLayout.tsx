import { Link, Outlet, useLocation } from "react-router-dom";
import { BookOpen, Search, Moon, Sun, Monitor, FileText, ScrollText, Share2, ListChecks } from "lucide-react";
import { useTheme } from "../theme-provider";
import { cn } from "../../lib/utils";

export default function AppLayout() {
  const { pathname } = useLocation();
  const { theme, setTheme } = useTheme();
  const isFullWidth = pathname === "/" || pathname === "/logs" || pathname === "/graph" || pathname === "/jobs";

  const navItems = [
    { name: "Query", path: "/", icon: Search },
    { name: "Articles", path: "/articles", icon: FileText },
    { name: "Notes", path: "/notes", icon: BookOpen },
    { name: "Graph", path: "/graph", icon: Share2 },
    { name: "Jobs", path: "/jobs", icon: ListChecks },
    { name: "Logs", path: "/logs", icon: ScrollText },
  ];

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card flex flex-col hidden md:flex">
        <div className="h-14 flex items-center px-4 border-b border-border">
          <BookOpen className="w-6 h-6 mr-2 text-primary" />
          <span className="font-bold text-lg tracking-tight">Knowledge Base</span>
        </div>
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.path || (item.path !== "/" && pathname.startsWith(item.path));
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center px-3 py-2 rounded-md transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground"
                }`}
              >
                <item.icon className="w-5 h-5 mr-3" />
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-border flex items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground">Theme</span>
          <div className="flex bg-secondary rounded-md border border-border">
            <button
              onClick={() => setTheme("light")}
              className={`p-1.5 rounded-l-md ${theme === "light" ? "bg-background shadow-sm" : "text-muted-foreground"}`}
            >
              <Sun className="w-4 h-4" />
            </button>
            <button
              onClick={() => setTheme("dark")}
              className={`p-1.5 ${theme === "dark" ? "bg-background shadow-sm" : "text-muted-foreground"}`}
            >
              <Moon className="w-4 h-4" />
            </button>
            <button
              onClick={() => setTheme("system")}
              className={`p-1.5 rounded-r-md ${theme === "system" ? "bg-background shadow-sm" : "text-muted-foreground"}`}
            >
              <Monitor className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="h-14 border-b border-border bg-card flex items-center justify-between px-4 md:hidden">
          <div className="flex items-center">
            <BookOpen className="w-5 h-5 mr-2 text-primary" />
            <span className="font-bold">Knowledge Base</span>
          </div>
        </header>

        <nav className="grid grid-cols-7 border-b border-border bg-card p-2 gap-1 md:hidden">
          {navItems.map((item) => {
            const isActive = pathname === item.path || (item.path !== "/" && pathname.startsWith(item.path));
            return (
              <Link
                key={`mobile-${item.name}`}
                to={item.path}
                className={`flex flex-col items-center justify-center gap-1 rounded-md px-2 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-secondary-foreground"
                }`}
              >
                <item.icon className="w-4 h-4" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
        
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6">
          <div className={cn("h-full w-full", isFullWidth ? "max-w-none" : "mx-auto max-w-5xl")}>
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
