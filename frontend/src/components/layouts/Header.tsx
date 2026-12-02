import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Calendar } from "lucide-react";
import { cn } from "#lib/utils";
import { navItems, pageWidth } from "./navItems";
import { BAR_HEIGHT } from "./barHeight";

const formatToday = () =>
  new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" });

export default function Header() {
  const { pathname } = useLocation();
  const title = navItems.find((item) => item.path === pathname)?.label;
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 4);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [pathname]);

  return (
    <header className={cn(BAR_HEIGHT, "sticky top-0 z-10 hidden md:flex shrink-0 items-center md:px-6")}>
      {/* Same width as the page below, so the bar lines up with the cards under it */}
      <div className={cn(pageWidth(pathname), "mx-auto w-full px-4")}>
        <div className="relative flex h-12 items-center justify-between px-6">
          {/* Clear over the top of the page. Once content scrolls under it, a glass capsule
              fades in: darker than the cards so it reads as a layer above them, and round
              so it is not mistaken for one more card */}
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-0 -z-10 rounded-full bg-canvas/65 backdrop-blur-lg inset-shadow-2xs inset-shadow-fg/10 shadow-xl shadow-ink/40 transition-opacity duration-300",
              scrolled ? "opacity-100" : "opacity-0",
            )}
          />
          <h1 className="text-lg 2xl:text-xl font-semibold text-fg">{title}</h1>
          <p className="flex items-center gap-2 text-xs 2xl:text-sm text-fg-3">
            <Calendar size={14} strokeWidth={1.75} aria-hidden="true" />
            {/* Read on every render, not once at load, so a tab left open overnight is right */}
            {formatToday()}
          </p>
        </div>
      </div>
    </header>
  );
}
