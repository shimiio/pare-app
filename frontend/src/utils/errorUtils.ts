import axios from "axios";

export const extractErrors = (error: unknown): string[] => {
  if (axios.isAxiosError(error) && error.response?.data?.errors) {
    return Object.values(error.response.data.errors).flat() as string[];
  }
  return [];
};

export const UNEXPECTED_ERROR = "Something went wrong. Please try again.";

// Every message the API sent back, for showing under a form. The API answers with either
// { error: "..." } (a rule like "wrong password") or { errors: { field: [...] } } (validation);
// anything else, such as no connection, gets one general line.
export const getErrorMessages = (error: unknown): string[] => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (typeof data?.error === "string") return [data.error];
    const fields = extractErrors(error);
    if (fields.length) return fields;
  }
  return [UNEXPECTED_ERROR];
};
