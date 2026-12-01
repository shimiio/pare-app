import Logo from "#components/ui/Logo";
import type { Subscription } from "../../types";
import { getDomain } from "../../utils/formatUtils";

interface ServiceIconProps {
  subscription: Pick<Subscription, "serviceUrl">;
}

// The service's favicon, or the pear when the subscription has no website. Always 24px.
export default function ServiceIcon({ subscription }: ServiceIconProps) {
  if (subscription.serviceUrl.length <= 3) return <Logo scale={2} />;

  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${getDomain(subscription.serviceUrl)}&sz=64`}
      width={24}
      height={24}
      alt=""
      className="rounded-sm shrink-0"
    />
  );
}
