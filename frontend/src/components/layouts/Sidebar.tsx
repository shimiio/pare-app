import { NavLink } from "react-router-dom";
import { cn } from "#lib/utils";
import Avatar from "#components/ui/Avatar";
import Brand from "#components/ui/Brand";
import { useUser } from "#hooks/useUser";
import { navItems } from "./navItems";
import { BAR_HEIGHT } from "./barHeight";

export default function Sidebar() {
  const { data } = useUser();

  return (
    <nav className="hidden md:flex sticky top-0 h-dvh w-56 2xl:w-64 shrink-0 flex-col bg-surface/25 backdrop-blur-md transform-gpu px-3 pb-4">
      {/* As tall as the header, so the logo and the page title sit on one line */}
      <div className={cn(BAR_HEIGHT, "flex shrink-0 items-center px-3")}>
        <Brand />
      </div>

      <div className="mt-4 flex flex-col gap-1">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm 2xl:text-base transition-colors duration-200",
                isActive ? "bg-fg/6 text-fg" : "text-fg-3 hover:bg-fg/4 hover:text-fg",
              )
            }
          >
            {({ isActive }) => (
              <>
                {/* A square pixel of pear on the edge marks where you are */}
                {isActive && (
                  <span aria-hidden="true" className="absolute -left-3 h-4 w-1 bg-pear" />
                )}
                <item.icon
                  size={16}
                  className={cn("shrink-0 transition-colors", isActive && "text-pear")}
                />
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>

      {/* Who is signed in; their settings are one click away */}
      <NavLink
        to="/settings"
        className="mt-auto flex items-center gap-3 rounded-xl p-2 transition-colors duration-200 hover:bg-fg/4"
      >
        <Avatar name={data?.name} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm text-fg">{data?.name}</p>
          <p className="truncate text-xs text-fg-4">{data?.email}</p>
        </div>
      </NavLink>
    </nav>
  );
}
