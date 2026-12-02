import { useEffect, useRef, useState } from "react";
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
  const ref = useRef<HTMLElement>(null);
  // Clear over the top of the page; frosted once content scrolls under it
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const scroller = ref.current?.parentElement;
    if (!scroller) return;
    const update = () => setScrolled(scroller.scrollTop > 4);
    update();
    scroller.addEventListener("scroll", update, { passive: true });
    return () => scroller.removeEventListener("scroll", update);
  }, [pathname]);

  return (
    <header
      ref={ref}
      className={cn(
        BAR_HEIGHT,
        "sticky top-0 z-10 hidden md:flex shrink-0 items-center border-b md:px-6 transform-gpu transition-[background-color,border-color] duration-300",
        scrolled
          ? "border-fg/6 bg-canvas/50 backdrop-blur-md"
          : "border-transparent",
      )}
    >
      {/* Same width as the page below, so the title starts where the content starts */}
      <div className={cn(pageWidth(pathname), "mx-auto flex w-full items-center justify-between px-4")}>
        <h1 className="text-lg 2xl:text-xl font-semibold text-fg">{title}</h1>
        <p className="flex items-center gap-2 text-xs 2xl:text-sm text-fg-3">
          <Calendar size={14} strokeWidth={1.75} aria-hidden="true" />
          {/* Read on every render, not once at load, so a tab left open overnight is right */}
          {formatToday()}
        </p>
      </div>
    </header>
  );
}
