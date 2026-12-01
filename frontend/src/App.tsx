import { useEffect } from "react";
import { RouterProvider } from "react-router-dom";
import { router } from "./router";
import { useAuthStore } from "./store/useAuthStore";
import axios from "axios";
import { refreshSession, isSessionEnded } from "./api/auth";
import LoadingState from "./components/ui/LoadingState";

const STARTUP_REFRESH_ATTEMPTS = 3;

// Wait as long as the server asks (Retry-After on a 429), otherwise 1s, 2s, ...; at most 5s
const retryDelayMs = (error: unknown, attempt: number) => {
  const retryAfter = axios.isAxiosError(error) ? Number(error.response?.headers["retry-after"]) : NaN;
  const ms = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 1000 * 2 ** attempt;
  return Math.min(ms, 5000);
};

export default function App() {
  const setToken = useAuthStore((state) => state.setToken);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const setLoading = useAuthStore((state) => state.setLoading);
  const isLoading = useAuthStore((state) => state.isLoading);

  useEffect(() => {
    let cancelled = false;

    const checkAuth = async () => {
      for (let attempt = 1; ; attempt++) {
        try {
          const token = await refreshSession();
          if (!cancelled) setToken(token);
          break;
        } catch (error) {
          // Logged out only when the server says the session is over, or after a few failed tries
          if (isSessionEnded(error) || attempt === STARTUP_REFRESH_ATTEMPTS) {
            if (!cancelled) clearAuth();
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, retryDelayMs(error, attempt - 1)));
          if (cancelled) return;
        }
      }
      if (!cancelled) setLoading(false);
    };

    checkAuth();
    return () => {
      cancelled = true;
    };
  }, [setToken, clearAuth, setLoading]);

  if (isLoading) {
    return (
      <div className="flex h-dvh items-center justify-center bg-canvas">
        <LoadingState />
      </div>
    );
  }

  return (
    <>
      {/* Pure CSS (see .app-bg in index.css): cheap enough for phones too */}
      <div className="fixed inset-0 -z-10 app-bg" aria-hidden="true" />
      <RouterProvider router={router} />
    </>
  );
}
