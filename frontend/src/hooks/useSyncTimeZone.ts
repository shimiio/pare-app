import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { updateUserTimeZone } from "../api/user";
import { deviceTimeZone } from "../utils/timeZoneUtils";
import { useUser } from "./useUser";

// An account without a time zone (made before there were any, or just signed up) takes this
// device's, once. A zone the user picked in Settings is never overwritten.
export const useSyncTimeZone = () => {
  const { data: user } = useUser();
  const queryClient = useQueryClient();
  const sent = useRef(false);

  useEffect(() => {
    if (!user || user.timeZone !== null || sent.current) return;
    sent.current = true;

    updateUserTimeZone(deviceTimeZone())
      .then(() => queryClient.invalidateQueries({ queryKey: ["user"] }))
      // Not worth bothering the user: the server assumes Vienna, and Settings can set it
      .catch(() => {});
  }, [user, queryClient]);
};
