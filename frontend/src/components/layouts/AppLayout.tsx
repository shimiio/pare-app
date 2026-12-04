import { Outlet, ScrollRestoration } from "react-router-dom";
import BottomNav from "./BottomNav";
import DemoBanner from "./DemoBanner";
import { useSyncTimeZone } from "../../hooks/useSyncTimeZone";
import Header from "./Header";
import Sidebar from "./Sidebar";

// Room under the content for the floating bottom nav on phones: its 3.5rem plus its bottom
// padding (see BottomNav). Without it the last items would stay hidden behind the nav.
const BOTTOM_NAV_SPACE =
  "pb-[calc(3.5rem+max(0.25rem,env(safe-area-inset-bottom)))] md:pb-0";

// The window scrolls, not a box in the layout, so phone browsers can hide their toolbars
// on the way down. The sidebar and header stay put with sticky instead.
export default function AppLayout() {
  useSyncTimeZone();

  return (
    <div className="flex flex-col md:flex-row min-h-dvh w-full text-fg pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
      <Sidebar />
      <div
        className={`flex-1 min-w-0 flex flex-col pt-[env(safe-area-inset-top)] md:pt-0 ${BOTTOM_NAV_SPACE}`}
      >
        <Header />
        {/* No top padding: the header above is already as tall as a bar */}
        <main className="flex-1 md:px-6 md:pb-6">
          <DemoBanner />
          <Outlet />
        </main>
      </div>
      <BottomNav />
      {/* A new page starts at its top; back and forward return to where you were */}
      <ScrollRestoration />
    </div>
  );
}
