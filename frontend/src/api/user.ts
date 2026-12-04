import { apiClient } from "./client";

export const getUser = () => apiClient.get("/user");

export const updateUserName = (name: string) =>
  apiClient.patch("/user/update-name", { name });

export const changeUserEmail = (email: string) =>
  apiClient.patch("/user/change-email", { email });

export const changeUserPassword = (
  currentPassword: string,
  newPassword: string,
) =>
  apiClient.patch("/user/change-password", {
    currentPassword,
    newPassword,
  });

export const updateUserCurrency = (currency: string) =>
  apiClient.patch("/user/update-currency", { currency });

export const updateUserTimeZone = (timeZone: string) =>
  apiClient.patch("/user/update-timezone", { timeZone });

export const updateUserReminders = (daysBefore: number, hour: number) =>
  apiClient.patch("/user/update-reminders", { daysBefore, hour });

export const deleteUser = () => apiClient.delete("/user");
