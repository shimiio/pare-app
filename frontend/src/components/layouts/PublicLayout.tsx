import { Outlet } from "react-router-dom";

export default function PublicLayout() {
  return (
    <div className="flex flex-col min-h-dvh w-full text-fg pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  );
}
