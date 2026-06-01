import type { User } from '@/types/mongodb';

export interface AuthResult {
  success: boolean;
  user?: User;
  token?: string;
  error?: string;
}

export class AuthService {
  static async signUp(email: string, password: string, displayName?: string): Promise<AuthResult> {
    try {
      const response = await fetch('http://localhost:3001/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, displayName }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        return { success: false, error: data.error || 'Signup failed' };
      }
      
      return {
        success: true,
        user: data.user,
        token: data.token
      };
    } catch (error) {
      console.error('Signup error:', error);
      return { success: false, error: 'Signup failed' };
    }
  }
  
  static async signIn(email: string, password: string): Promise<AuthResult> {
    try {
      const response = await fetch('http://localhost:3001/api/auth/signin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      
      if (!response.ok) {
        return { success: false, error: data.error || 'Signin failed' };
      }
      
      return {
        success: true,
        user: data.user,
        token: data.token
      };
    } catch (error) {
      console.error('Signin error:', error);
      return { success: false, error: 'Signin failed' };
    }
  }
  
  static verifyToken(token: string): { userId: string; email: string } | null {
    try {
      // Simple token parsing - in production, this should be done server-side
      const payload = token.split('.')[1];
      if (!payload) return null;
      
      const decoded = JSON.parse(atob(payload));
      return { userId: decoded.userId, email: decoded.email };
    } catch (error) {
      return null;
    }
  }
}
