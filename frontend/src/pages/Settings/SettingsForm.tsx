import type { User } from "../../types";
import AccountSection from "./AccountSection";
import SecuritySection from "./SecuritySection";
import PreferencesSection from "./PreferencesSection";
import DangerZoneSection from "./DangerZoneSection";
import { pageWidth } from "../../components/layouts/navItems";

export default function SettingsForm({ user }: { user: User }) {
  return (
    <div className={`${pageWidth("/settings")} mx-auto w-full px-4 py-6 md:py-8 flex flex-col gap-6 md:gap-8`}>
      <AccountSection user={user} />
      <PreferencesSection user={user} />
      <SecuritySection isDemo={user.isDemo} />
      <DangerZoneSection />
    </div>
  );
}
