export interface User {
  _id: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserDocument {
  _id: string;
  email: string;
  passwordHash: string;
  displayName?: string;
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AnalysisResult {
  _id: string;
  userId: string;
  schema: {
    rowCount: number;
    columns: Array<{
      name: string;
      type: string;
      missing: number;
      unique: number;
      min?: number;
      max?: number;
      mean?: number;
      median?: number;
      stdDev?: number;
      sum?: number;
      categories?: string[];
    }>;
    numericalColumns: string[];
    categoricalColumns: string[];
    temporalColumns: string[];
  };
  kpis: Array<{
    id: string;
    name: string;
    value: string | number;
    formula: string;
    importance: number;
    meaning: string;
    trend?: "up" | "down" | "stable";
    changePercent?: number;
    recommendedChart: string;
    chartData: Record<string, unknown>[];
    category: string;
  }>;
  rawData: Record<string, unknown>[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatMessage {
  _id: string;
  userId: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}
