import { apiClient } from "./client";

export const getCurrencyRates = async (
  currency: string,
): Promise<Record<string, number>> => {
  // Axios has already parsed the JSON, so response.data is the rates object
  const response = await apiClient.get(`/currency/${currency}`);
  return response.data;
};
