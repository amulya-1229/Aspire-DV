import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { DataService } from "@/services/data";
import { connectToDatabase, getDatabase } from "@/lib/mongodb";
import { MongoClient, ObjectId } from "mongodb";

// Mock MongoDB functions
const mockCollection = {
  insertOne: vi.fn(),
  find: vi.fn(),
  deleteOne: vi.fn()
};

const mockDb = {
  collection: vi.fn(() => mockCollection)
};

vi.mock("@/lib/mongodb", () => ({
  connectToDatabase: vi.fn(),
  getDatabase: vi.fn(() => mockDb)
}));

describe("DataService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("saveAnalysisResult", () => {
    it("should successfully save an analysis result", async () => {
      const userId = "user123";
      const analysisData = {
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

      const mockInsertedId = new ObjectId();
      mockCollection.insertOne.mockResolvedValueOnce({ insertedId: mockInsertedId });

      const result = await DataService.saveAnalysisResult(userId, analysisData);

      expect(result).toBe(mockInsertedId.toString());
      expect(mockDb.collection).toHaveBeenCalledWith("analysis_results");
      expect(mockCollection.insertOne).toHaveBeenCalledWith(
        expect.objectContaining({
          ...analysisData,
          userId,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date)
        })
      );
    });

    it("should handle database errors", async () => {
      const userId = "user123";
      const analysisData = {
        schema: { rowCount: 0, columns: [], numericalColumns: [], categoricalColumns: [], temporalColumns: [] },
        kpis: [],
        rawData: []
      };

      mockCollection.insertOne.mockRejectedValueOnce(new Error("Database error"));

      await expect(DataService.saveAnalysisResult(userId, analysisData)).rejects.toThrow("Database error");
    });
  });

  describe("getAnalysisResults", () => {
    it("should successfully get analysis results for a user", async () => {
      const userId = "user123";
      const mockResults = [
        {
          _id: new ObjectId(),
          userId,
          schema: { rowCount: 100, columns: [], numericalColumns: [], categoricalColumns: [], temporalColumns: [] },
          kpis: [],
          rawData: [],
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const mockCursor = {
        sort: vi.fn().mockReturnThis(),
        toArray: vi.fn().mockResolvedValueOnce(mockResults)
      };

      mockCollection.find.mockReturnValueOnce(mockCursor);

      const results = await DataService.getAnalysisResults(userId);

      expect(results).toEqual(mockResults);
      expect(mockDb.collection).toHaveBeenCalledWith("analysis_results");
      expect(mockCollection.find).toHaveBeenCalledWith({ userId });
      expect(mockCursor.sort).toHaveBeenCalledWith({ createdAt: -1 });
    });

    it("should handle empty results", async () => {
      const userId = "user123";

      const mockCursor = {
        sort: vi.fn().mockReturnThis(),
        toArray: vi.fn().mockResolvedValueOnce([])
      };

      mockCollection.find.mockReturnValueOnce(mockCursor);

      const results = await DataService.getAnalysisResults(userId);

      expect(results).toEqual([]);
    });

    it("should handle database errors", async () => {
      const userId = "user123";

      mockCollection.find.mockReturnValueOnce({
        sort: vi.fn().mockReturnThis(),
        toArray: vi.fn().mockRejectedValueOnce(new Error("Database error"))
      });

      await expect(DataService.getAnalysisResults(userId)).rejects.toThrow("Database error");
    });
  });

  describe("deleteAnalysisResult", () => {
    it("should successfully delete an analysis result", async () => {
      const id = new ObjectId().toString();

      mockCollection.deleteOne.mockResolvedValueOnce({ deletedCount: 1 });

      const result = await DataService.deleteAnalysisResult(id);

      expect(result).toBe(true);
      expect(mockDb.collection).toHaveBeenCalledWith("analysis_results");
      expect(mockCollection.deleteOne).toHaveBeenCalledWith({ _id: new ObjectId(id) });
    });

    it("should return false when analysis result not found", async () => {
      const id = new ObjectId().toString();

      mockCollection.deleteOne.mockResolvedValueOnce({ deletedCount: 0 });

      const result = await DataService.deleteAnalysisResult(id);

      expect(result).toBe(false);
    });

    it("should handle invalid ObjectId", async () => {
      const invalidId = "invalid-id";

      await expect(DataService.deleteAnalysisResult(invalidId)).rejects.toThrow();
    });

    it("should handle database errors", async () => {
      const id = new ObjectId().toString();

      mockCollection.deleteOne.mockRejectedValueOnce(new Error("Database error"));

      await expect(DataService.deleteAnalysisResult(id)).rejects.toThrow("Database error");
    });
  });
});
