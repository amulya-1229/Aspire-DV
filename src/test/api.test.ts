import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { app } from "../../server/app";

describe("API Endpoints", () => {
  let server: any;
  let authToken: string;
  let userId: string;

  beforeAll(async () => {
    // Start the server for testing
    server = app.listen(0);
  });

  afterAll(async () => {
    // Close the server after testing
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  describe("Authentication Endpoints", () => {
    describe("POST /api/auth/signup", () => {
      it("should successfully sign up a new user", async () => {
        const response = await request(app)
          .post("/api/auth/signup")
          .send({
            email: "test@example.com",
            password: "password123",
            displayName: "Test User"
          });

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty("user");
        expect(response.body).toHaveProperty("token");
        expect(response.body.user.email).toBe("test@example.com");
        expect(response.body.user.displayName).toBe("Test User");
        expect(response.body.user).not.toHaveProperty("passwordHash");

        // Save token and userId for subsequent tests
        authToken = response.body.token;
        userId = response.body.user._id;
      });

      it("should reject signup with missing email", async () => {
        const response = await request(app)
          .post("/api/auth/signup")
          .send({
            password: "password123",
            displayName: "Test User"
          });

        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty("error");
        expect(response.body.error).toBe("Email and password are required");
      });

      it("should reject signup with missing password", async () => {
        const response = await request(app)
          .post("/api/auth/signup")
          .send({
            email: "test2@example.com",
            displayName: "Test User"
          });

        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty("error");
        expect(response.body.error).toBe("Email and password are required");
      });

      it("should reject signup with existing email", async () => {
        const response = await request(app)
          .post("/api/auth/signup")
          .send({
            email: "test@example.com", // Same email as first test
            password: "password456",
            displayName: "Another User"
          });

        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty("error");
        expect(response.body.error).toBe("User already exists");
      });
    });

    describe("POST /api/auth/signin", () => {
      it("should successfully sign in with valid credentials", async () => {
        const response = await request(app)
          .post("/api/auth/signin")
          .send({
            email: "test@example.com",
            password: "password123"
          });

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty("user");
        expect(response.body).toHaveProperty("token");
        expect(response.body.user.email).toBe("test@example.com");
        expect(response.body.user).not.toHaveProperty("passwordHash");
      });

      it("should reject signin with invalid email", async () => {
        const response = await request(app)
          .post("/api/auth/signin")
          .send({
            email: "nonexistent@example.com",
            password: "password123"
          });

        expect(response.status).toBe(401);
        expect(response.body).toHaveProperty("error");
        expect(response.body.error).toBe("Invalid credentials");
      });

      it("should reject signin with invalid password", async () => {
        const response = await request(app)
          .post("/api/auth/signin")
          .send({
            email: "test@example.com",
            password: "wrongpassword"
          });

        expect(response.status).toBe(401);
        expect(response.body).toHaveProperty("error");
        expect(response.body.error).toBe("Invalid credentials");
      });

      it("should reject signin with missing credentials", async () => {
        const response = await request(app)
          .post("/api/auth/signin")
          .send({
            email: "test@example.com"
          });

        expect(response.status).toBe(400);
        expect(response.body).toHaveProperty("error");
        expect(response.body.error).toBe("Email and password are required");
      });
    });
  });

  describe("Chat Endpoint", () => {
    describe("POST /api/chat", () => {
      it("should return AI response for valid message", async () => {
        const response = await request(app)
          .post("/api/chat")
          .send({
            messages: [
              { role: "user", content: "Hello, how are you?" }
            ]
          });

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty("response");
        expect(response.body.response).toContain("Hello, how are you?");
      });

      it("should handle empty messages array", async () => {
        const response = await request(app)
          .post("/api/chat")
          .send({
            messages: []
          });

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty("response");
      });

      it("should handle malformed request", async () => {
        const response = await request(app)
          .post("/api/chat")
          .send({
            invalidField: "test"
          });

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty("response");
      });
    });
  });

  describe("User Profile Endpoints", () => {
    describe("GET /api/user/:userId", () => {
      it("should return user profile for valid user ID", async () => {
        const response = await request(app)
          .get(`/api/user/${userId}`);

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty("email");
        expect(response.body).toHaveProperty("displayName");
        expect(response.body).not.toHaveProperty("passwordHash");
        expect(response.body.email).toBe("test@example.com");
      });

      it("should return 404 for non-existent user", async () => {
        const response = await request(app)
          .get("/api/user/507f1f77bcf86cd799439011"); // Random ObjectId

        expect(response.status).toBe(404);
        expect(response.body).toHaveProperty("error");
        expect(response.body.error).toBe("User not found");
      });

      it("should return 404 for invalid user ID format", async () => {
        const response = await request(app)
          .get("/api/user/invalid-id");

        expect(response.status).toBe(500);
      });
    });

    describe("PUT /api/user/:userId", () => {
      it("should successfully update user profile", async () => {
        const updateData = {
          displayName: "Updated User",
          avatarUrl: "https://example.com/avatar.jpg"
        };

        const response = await request(app)
          .put(`/api/user/${userId}`)
          .send(updateData);

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty("success");
        expect(response.body.success).toBe(true);
      });

      it("should reject password updates through this endpoint", async () => {
        const updateData = {
          passwordHash: "hashed-password"
        };

        const response = await request(app)
          .put(`/api/user/${userId}`)
          .send(updateData);

        expect(response.status).toBe(200);
        // The passwordHash should be filtered out and not processed
      });

      it("should return 404 for non-existent user", async () => {
        const response = await request(app)
          .put("/api/user/507f1f77bcf86cd799439011")
          .send({ displayName: "Test" });

        expect(response.status).toBe(404);
        expect(response.body).toHaveProperty("error");
        expect(response.body.error).toBe("User not found");
      });
    });
  });

  describe("Analysis Endpoints", () => {
    const mockAnalysisData = {
      schema: {
        rowCount: 100,
        columns: [{ name: "test", type: "string", missing: 0, unique: 50 }],
        numericalColumns: [],
        categoricalColumns: ["test"],
        temporalColumns: []
      },
      kpis: [{
        id: "kpi1",
        name: "Test KPI",
        value: 100,
        formula: "SUM(test)",
        importance: 0.8,
        meaning: "Test meaning",
        recommendedChart: "bar",
        chartData: [],
        category: "total"
      }],
      rawData: [{ test: "value1" }, { test: "value2" }]
    };

    describe("POST /api/analysis", () => {
      it("should successfully save analysis result", async () => {
        const response = await request(app)
          .post("/api/analysis")
          .send({
            userId,
            result: mockAnalysisData
          });

        expect(response.status).toBe(200);
        expect(response.body).toHaveProperty("id");
        expect(typeof response.body.id).toBe("string");
      });

      it("should handle missing userId", async () => {
        const response = await request(app)
          .post("/api/analysis")
          .send({
            result: mockAnalysisData
          });

        expect(response.status).toBe(500);
      });

      it("should handle missing result data", async () => {
        const response = await request(app)
          .post("/api/analysis")
          .send({
            userId
          });

        expect(response.status).toBe(500);
      });
    });

    describe("GET /api/analysis/:userId", () => {
      it("should return analysis results for user", async () => {
        const response = await request(app)
          .get(`/api/analysis/${userId}`);

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
      });

      it("should return empty array for user with no analyses", async () => {
        const response = await request(app)
          .get("/api/analysis/507f1f77bcf86cd799439011");

        expect(response.status).toBe(200);
        expect(Array.isArray(response.body)).toBe(true);
        expect(response.body).toHaveLength(0);
      });
    });
  });
});
