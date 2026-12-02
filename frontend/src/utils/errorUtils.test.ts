import { describe, it, expect } from "vitest";
import { extractErrors, getErrorMessages, UNEXPECTED_ERROR } from "./errorUtils";

describe("extractErrors", () => {
  const mockAxiosError = {
    isAxiosError: true,
    response: {
      data: {
        errors: {
          "Request.Name": ["Name is required"],
          "Request.Email": ["Invalid email format"],
        },
      },
    },
  };

  const mockAxiosErrorNoErrors = {
    isAxiosError: true,
    response: {
      data: {},
    },
  };

  it("should extract error messages from axios error response", () => {
    expect(extractErrors(mockAxiosError)).toEqual([
      "Name is required",
      "Invalid email format",
    ]);
  });

  it("should return empty array for non-axios error", () => {
    expect(extractErrors(new Error("something"))).toEqual([]);
  });

  it("should return empty array when no errors field in response", () => {
    expect(extractErrors(mockAxiosErrorNoErrors)).toEqual([]);
  });
});

describe("getErrorMessages", () => {
  it("should return a rule error as one message", () => {
    const error = { isAxiosError: true, response: { data: { error: "Wrong password" } } };
    expect(getErrorMessages(error)).toEqual(["Wrong password"]);
  });

  it("should return every validation message", () => {
    const error = { isAxiosError: true, response: { data: { errors: { Name: ["Required"], Price: ["Too big"] } } } };
    expect(getErrorMessages(error)).toEqual(["Required", "Too big"]);
  });

  it("should fall back to one general line when there is nothing to show", () => {
    expect(getErrorMessages({ isAxiosError: true })).toEqual([UNEXPECTED_ERROR]);
    expect(getErrorMessages(new Error("offline"))).toEqual([UNEXPECTED_ERROR]);
  });
});
