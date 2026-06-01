import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { AuthService } from "@/services/auth";

// Mock fetch for API calls
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe("AuthService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("signUp", () => {
    it("should successfully sign up a new user", async () => {
      const mockUser = {
        _id: "123",
        email: "test@example.com",
        displayName: "Test User",
        avatarUrl: null,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      const mockToken = "mock-jwt-token";

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ user: mockUser, token: mockToken })
      });

      const result = await AuthService.signUp("test@example.com", "password123", "Test User");

      expect(result.success).toBe(true);
      expect(result.user).toEqual(mockUser);
      expect(result.token).toBe(mockToken);
      expect(mockFetch).toHaveBeenCalledWith("http://localhost:3001/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: "test@example.com",
          password: "password123",
          displayName: "Test User"
        })
      });
    });

    it("should handle user already exists error", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: "User already exists" })
      });

      const result = await AuthService.signUp("existing@example.com", "password123");

      expect(result.success).toBe(false);
      expect(result.error).toBe("User already exists");
      expect(result.user).toBeUndefined();
      expect(result.token).toBeUndefined();
    });

    it("should handle network errors", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network error"));

      const result = await AuthService.signUp("test@example.com", "password123");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Signup failed");
    });

    it("should handle missing email or password", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: "Email and password are required" })
      });

      const result = await AuthService.signUp("", "password123");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Email and password are required");
    });
  });

  describe("signIn", () => {
    it("should successfully sign in an existing user", async () => {
      const mockUser = {
        _id: "123",
        email: "test@example.com",
        displayName: "Test User",
        avatarUrl: null,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      const mockToken = "mock-jwt-token";

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ user: mockUser, token: mockToken })
      });

      const result = await AuthService.signIn("test@example.com", "password123");

      expect(result.success).toBe(true);
      expect(result.user).toEqual(mockUser);
      expect(result.token).toBe(mockToken);
      expect(mockFetch).toHaveBeenCalledWith("http://localhost:3001/api/auth/signin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: "test@example.com",
          password: "password123"
        })
      });
    });

    it("should handle invalid credentials", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: "Invalid credentials" })
      });

      const result = await AuthService.signIn("test@example.com", "wrongpassword");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Invalid credentials");
      expect(result.user).toBeUndefined();
      expect(result.token).toBeUndefined();
    });

    it("should handle network errors", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network error"));

      const result = await AuthService.signIn("test@example.com", "password123");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Signin failed");
    });
  });

  describe("verifyToken", () => {
    it("should verify a valid JWT token", () => {
      // Create a mock JWT token (header.payload.signature)
      const payload = { userId: "123", email: "test@example.com" };
      const encodedPayload = btoa(JSON.stringify(payload));
      const mockToken = `header.${encodedPayload}.signature`;

      const result = AuthService.verifyToken(mockToken);

      expect(result).toEqual({ userId: "123", email: "test@example.com" });
    });

    it("should return null for invalid token format", () => {
      const invalidToken = "invalid-token-format";

      const result = AuthService.verifyToken(invalidToken);

      expect(result).toBeNull();
    });

    it("should return null for malformed token", () => {
      const malformedToken = "header.invalid-base64.signature";

      const result = AuthService.verifyToken(malformedToken);

      expect(result).toBeNull();
    });

    it("should return null for empty token", () => {
      const result = AuthService.verifyToken("");

      expect(result).toBeNull();
    });
  });
});
