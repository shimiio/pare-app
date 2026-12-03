import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { logout, startDemo } from "../api/auth";
import { useAuthStore } from "../store/useAuthStore";
import { getErrorMessages } from "../utils/errorUtils";

// Into a demo: the API makes a fresh account with sample data and signs it in
export const useStartDemo = () => {
  const setToken = useAuthStore((state) => state.setToken);
  const navigate = useNavigate();

  return useMutation({
    mutationFn: startDemo,
    onSuccess: (response) => {
      setToken(response.data.jwtToken);
      navigate("/dashboard");
    },
  });
};

// What to say when a demo could not start. The per-IP limit answers 429 with plain text,
// which getErrorMessages would turn into "Something went wrong".
export const demoErrorMessage = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 429 && typeof error.response.data !== "object"
    ? "Too many demos from your network. Please try again in an hour."
    : getErrorMessages(error)[0];

// Out of the app: for a demo, the API also deletes the account, since nobody can sign back into it
export const useLogout = () => {
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.clear();
      clearAuth();
      navigate("/");
    },
  });
};

// "23 h", or "less than an hour" near the end
export const timeLeft = (expiresAtUtc: string, now = Date.now()) => {
  const hours = Math.floor((new Date(expiresAtUtc).getTime() - now) / 3_600_000);
  return hours >= 1 ? `${hours} h` : "less than an hour";
};
