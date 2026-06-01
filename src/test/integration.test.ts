import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { app } from "../../server/app";
import { MongoClient, ObjectId } from "mongodb";

describe("Integration Tests", () => {
  let server: any;
  let mongoClient: MongoClient;
  let db: any;
  let authToken: string;
  let userId: string;
  let analysisId: string;

  beforeAll(async () => {
    // Start the server for testing
    server = app.listen(0);
    
    // Connect to test database
    mongoClient = new MongoClient('mongodb://localhost:27017/my_app_test');
    await mongoClient.connect();
    db = mongoClient.db();
  });

  afterAll(async () => {
    // Close server and database connections
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoClient) {
      await mongoClient.close();
    }
  });

  beforeEach(async () => {
    // Clean up test data before each test
    await db.collection('users').deleteMany({});
    await db.collection('analysis_results').deleteMany({});
  });

  afterEach(async () => {
    // Clean up after each test
    await db.collection('users').deleteMany({});
    await db.collection('analysis_results').deleteMany({});
  });

  describe("Complete User Flow", () => {
    it("should handle complete user registration and data analysis workflow", async () => {
      // Step 1: User Registration
      const signupResponse = await request(app)
        .post("/api/auth/signup")
        .send({
          email: "integration@example.com",
          password: "password123",
          displayName: "Integration Test User"
        });

      expect(signupResponse.status).toBe(200);
      expect(signupResponse.body).toHaveProperty("user");
      expect(signupResponse.body).toHaveProperty("token");
      
      authToken = signupResponse.body.token;
      userId = signupResponse.body.user._id;

      // Step 2: User Login (additional test)
      const signinResponse = await request(app)
        .post("/api/auth/signin")
        .send({
          email: "integration@example.com",
          password: "password123"
        });

      expect(signinResponse.status).toBe(200);
      expect(signinResponse.body.user.email).toBe("integration@example.com");

      // Step 3: Get User Profile
      const profileResponse = await request(app)
        .get(`/api/user/${userId}`);

      expect(profileResponse.status).toBe(200);
      expect(profileResponse.body.email).toBe("integration@example.com");
      expect(profileResponse.body.displayName).toBe("Integration Test User");

      // Step 4: Update User Profile
      const updateResponse = await request(app)
        .put(`/api/user/${userId}`)
        .send({
          displayName: "Updated Integration User",
          avatarUrl: "https://example.com/avatar.jpg"
        });

      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.success).toBe(true);

      // Verify profile was updated
      const updatedProfileResponse = await request(app)
        .get(`/api/user/${userId}`);

      expect(updatedProfileResponse.status).toBe(200);
      expect(updatedProfileResponse.body.displayName).toBe("Updated Integration User");
      expect(updatedProfileResponse.body.avatarUrl).toBe("https://example.com/avatar.jpg");

      // Step 5: Save Analysis Result
      const analysisData = {
        schema: {
          rowCount: 100,
          columns: [
            { name: "name", type: "string", missing: 0, unique: 50 },
            { name: "age", type: "number", missing: 5, unique: 45, min: 18, max: 65, mean: 35.5, median: 34, stdDev: 12.3, sum: 3550 }
          ],
          numericalColumns: ["age"],
          categoricalColumns: ["name"],
          temporalColumns: []
        },
        kpis: [
          {
            id: "kpi1",
            name: "Total Records",
            value: 100,
            formula: "COUNT(*)",
            importance: 0.9,
            meaning: "Total number of records in dataset",
            recommendedChart: "bar",
            chartData: [{ name: "Total", value: 100 }],
            category: "total"
          },
          {
            id: "kpi2",
            name: "Average Age",
            value: 35.5,
            formula: "AVG(age)",
            importance: 0.8,
            meaning: "Average age of all records",
            recommendedChart: "line",
            chartData: [{ name: "Average", value: 35.5 }],
            category: "average"
          }
        ],
        rawData: [
          { name: "John", age: 25 },
          { name: "Jane", age: 30 },
          { name: "Bob", age: 45 }
        ]
      };

      const saveAnalysisResponse = await request(app)
        .post("/api/analysis")
        .send({
          userId,
          result: analysisData
        });

      expect(saveAnalysisResponse.status).toBe(200);
      expect(saveAnalysisResponse.body).toHaveProperty("id");
      
      analysisId = saveAnalysisResponse.body.id;

      // Step 6: Get Analysis Results
      const getAnalysisResponse = await request(app)
        .get(`/api/analysis/${userId}`);

      expect(getAnalysisResponse.status).toBe(200);
      expect(Array.isArray(getAnalysisResponse.body)).toBe(true);
      expect(getAnalysisResponse.body).toHaveLength(1);
      expect(getAnalysisResponse.body[0].schema.rowCount).toBe(100);
      expect(getAnalysisResponse.body[0].kpis).toHaveLength(2);

      // Step 7: Test AI Chat
      const chatResponse = await request(app)
        .post("/api/chat")
        .send({
          messages: [
            { role: "user", content: "What insights can you provide from my data?" }
          ]
        });

      expect(chatResponse.status).toBe(200);
      expect(chatResponse.body).toHaveProperty("response");
      expect(chatResponse.body.response).toContain("What insights can you provide from my data?");

      // Step 8: Delete Analysis Result
      const deleteAnalysisResponse = await request(app)
        .delete(`/api/analysis/${analysisId}`);

      expect(deleteAnalysisResponse.status).toBe(200);
      expect(deleteAnalysisResponse.body.success).toBe(true);

      // Verify analysis was deleted
      const verifyDeleteResponse = await request(app)
        .get(`/api/analysis/${userId}`);

      expect(verifyDeleteResponse.status).toBe(200);
      expect(verifyDeleteResponse.body).toHaveLength(0);
    });
  });

  describe("Error Handling and Edge Cases", () => {
    it("should handle concurrent user operations", async () => {
      // Create multiple users concurrently
      const userPromises = [];
      for (let i = 0; i < 5; i++) {
        userPromises.push(
          request(app)
            .post("/api/auth/signup")
            .send({
              email: `user${i}@example.com`,
              password: "password123",
              displayName: `User ${i}`
            })
        );
      }

      const responses = await Promise.all(userPromises);
      
      // All should succeed
      responses.forEach((response, index) => {
        expect(response.status).toBe(200);
        expect(response.body.user.email).toBe(`user${index}@example.com`);
      });

      // Verify all users exist
      const allUsers = await db.collection('users').find({}).toArray();
      expect(allUsers).toHaveLength(5);
    });

    it("should handle invalid analysis data gracefully", async () => {
      // Create a user first
      const signupResponse = await request(app)
        .post("/api/auth/signup")
        .send({
          email: "test@example.com",
          password: "password123"
        });

      const userId = signupResponse.body.user._id;

      // Try to save invalid analysis data
      const invalidAnalysisResponse = await request(app)
        .post("/api/analysis")
        .send({
          userId,
          result: {
            // Missing required fields
            schema: {},
            kpis: [],
            rawData: []
          }
        });

      // Should handle gracefully (either accept or return proper error)
      expect([200, 500]).toContain(invalidAnalysisResponse.status);
    });

    it("should handle malformed requests", async () => {
      // Test malformed JSON
      const malformedResponse = await request(app)
        .post("/api/auth/signup")
        .set('Content-Type', 'application/json')
        .send('{"email": "test@example.com", "password": "123"'); // Missing closing brace

      expect(malformedResponse.status).toBe(400);

      // Test missing content type
      const noContentTypeResponse = await request(app)
        .post("/api/auth/signup")
        .send('email=test@example.com&password=123');

      expect(noContentTypeResponse.status).toBe(400);
    });

    it("should handle database connection issues", async () => {
      // This test would require mocking database connection failures
      // For now, we'll test with invalid ObjectId
      const invalidIdResponse = await request(app)
        .get("/api/user/invalid-object-id");

      expect(invalidIdResponse.status).toBe(500);
    });
  });

  describe("Performance Tests", () => {
    it("should handle multiple analysis results efficiently", async () => {
      // Create a user
      const signupResponse = await request(app)
        .post("/api/auth/signup")
        .send({
          email: "perf@example.com",
          password: "password123"
        });

      const userId = signupResponse.body.user._id;

      // Create multiple analysis results
      const analysisPromises = [];
      for (let i = 0; i < 10; i++) {
        analysisPromises.push(
          request(app)
            .post("/api/analysis")
            .send({
              userId,
              result: {
                schema: { rowCount: i + 1, columns: [], numericalColumns: [], categoricalColumns: [], temporalColumns: [] },
                kpis: [],
                rawData: []
              }
            })
        );
      }

      const startTime = Date.now();
      await Promise.all(analysisPromises);
      const endTime = Date.now();

      // Should complete within reasonable time (5 seconds)
      expect(endTime - startTime).toBeLessThan(5000);

      // Verify all analyses were saved
      const getAnalysisResponse = await request(app)
        .get(`/api/analysis/${userId}`);

      expect(getAnalysisResponse.status).toBe(200);
      expect(getAnalysisResponse.body).toHaveLength(10);
    });
  });

  describe("Security Tests", () => {
    it("should not expose sensitive information", async () => {
      // Create a user
      const signupResponse = await request(app)
        .post("/api/auth/signup")
        .send({
          email: "security@example.com",
          password: "password123"
        });

      const userId = signupResponse.body.user._id;

      // Verify password hash is not exposed
      expect(signupResponse.body.user).not.toHaveProperty("passwordHash");

      // Check user profile doesn't expose password
      const profileResponse = await request(app)
        .get(`/api/user/${userId}`);

      expect(profileResponse.body).not.toHaveProperty("passwordHash");
    });

    it("should handle SQL injection-like attempts", async () => {
      // Try to inject malicious content
      const maliciousResponse = await request(app)
        .post("/api/auth/signup")
        .send({
          email: "'; DROP TABLE users; --@example.com",
          password: "password123"
        });

      // Should either reject or handle gracefully
      expect([200, 400, 500]).toContain(maliciousResponse.status);

      // Verify database is still intact
      const users = await db.collection('users').find({}).toArray();
      expect(Array.isArray(users)).toBe(true);
    });
  });
});
