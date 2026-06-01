import { getDatabase } from '@/lib/mongodb';
import type { ChatMessage } from '@/types/mongodb';

export class ChatService {
  static async saveMessage(userId: string, role: "user" | "assistant", content: string): Promise<string> {
    const db = getDatabase();
    const collection = db.collection<ChatMessage>('chat_messages');
    
    const message = {
      userId,
      role,
      content,
      timestamp: new Date()
    };
    
    const result = await collection.insertOne(message as any);
    return result.insertedId.toString();
  }
  
  static async getChatHistory(userId: string, limit: number = 50): Promise<ChatMessage[]> {
    const db = getDatabase();
    const collection = db.collection<ChatMessage>('chat_messages');
    
    return await collection
      .find({ userId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray();
  }
  
  static async getAIResponse(messages: Array<{ role: string; content: string }>): Promise<string> {
    try {
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messages }),
      });
      
      if (!response.ok) {
        throw new Error('AI service unavailable');
      }
      
      const data = await response.json();
      return data.response;
    } catch (error) {
      console.error('AI Chat error:', error);
      return 'I apologize, but I\'m having trouble connecting to the AI service right now.';
    }
  }
}
