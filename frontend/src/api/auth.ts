import { apiClient } from "./client";

export const register = (name: string, email: string, password: string) =>
  apiClient.post("/auth/register", { name, email, password });

export const login = (email: string, password: string) =>
  apiClient.post("/auth/login", { email, password });

export const logout = () => apiClient.post("/auth/logout");

// A fresh demo account with sample data, signed in like after a sign-up
export const startDemo = () => apiClient.post("/auth/demo");

export { refreshSession, isSessionEnded } from "./client";
