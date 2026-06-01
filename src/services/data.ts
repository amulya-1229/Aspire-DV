import { getDatabase } from '@/lib/mongodb';
import type { AnalysisResult } from '@/types/mongodb';

export class DataService {
  static async saveAnalysisResult(userId: string, result: Omit<AnalysisResult, '_id' | 'userId' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const db = getDatabase();
    const collection = db.collection<AnalysisResult>('analysis_results');
    
    const doc = {
      ...result,
      userId,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const resultDoc = await collection.insertOne(doc as any);
    return resultDoc.insertedId.toString();
  }
  
  static async getAnalysisResults(userId: string): Promise<AnalysisResult[]> {
    const db = getDatabase();
    const collection = db.collection<AnalysisResult>('analysis_results');
    
    return await collection.find({ userId }).sort({ createdAt: -1 }).toArray();
  }
  
  static async deleteAnalysisResult(id: string): Promise<boolean> {
    const db = getDatabase();
    const collection = db.collection<AnalysisResult>('analysis_results');
    
    const result = await collection.deleteOne({ _id: new (require('mongodb')).ObjectId(id) });
    return result.deletedCount > 0;
  }
}
