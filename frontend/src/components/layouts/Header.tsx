import { useLocation } from "react-router-dom";
import { Calendar } from "lucide-react";

const routeTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/subscriptions": "Subscriptions",
  "/analytics": "Analytics",
  "/settings": "Settings",
};

const today = new Date().toLocaleDateString("en-US", {
  weekday: "long",
  day: "numeric",
  month: "long",
});

export default function Header() {
  const location = useLocation();
  const currentTitle = routeTitles[location.pathname];

  return (
    <header className="hidden md:flex flex-row justify-between transform-gpu border-b border-fg/5 bg-surface/10 p-4 md:p-6 2xl:p-7 md:px-8 lg:px-24 2xl:px-40 backdrop-blur-md sticky top-0 z-10">
      <div className="flex font-semibold text-fg items-center">
        {currentTitle}
      </div>
      <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-surface/5 border border-fg/10 rounded-lg transition-colors">
        <Calendar size={14} className="text-fg-3" strokeWidth={1.5} />
        <p className="text-xs 2xl:text-sm font-medium text-fg">
          <span className="text-fg-3 mr-1">Today is</span>
          {today}
        </p>
      </div>
    </header>
  );
}
