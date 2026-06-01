/**
 * AuthContext - Provides authentication state and methods throughout the app.
 * Uses MongoDB with JWT authentication.
 */
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { User } from "@/types/mongodb";
import { AuthService } from "@/services/auth";
import { useNavigate } from "react-router-dom";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signUp: (email: string, password: string, displayName?: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // Check for existing session in localStorage
    const token = localStorage.getItem('token');
    if (token) {
      const payload = AuthService.verifyToken(token);
      if (payload) {
        // TODO: Fetch user data from MongoDB
        setUser({
          _id: payload.userId,
          email: payload.email,
          displayName: undefined,
          avatarUrl: undefined,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    }
    setLoading(false);
  }, []);

  const signUp = useCallback(async (email: string, password: string, displayName?: string) => {
    const result = await AuthService.signUp(email, password, displayName);
    if (result.success && result.token) {
      localStorage.setItem('token', result.token);
      setUser(result.user!);
      navigate('/dashboard');
    }
    return { error: result.error || null };
  }, [navigate]);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await AuthService.signIn(email, password);
    if (result.success && result.token) {
      localStorage.setItem('token', result.token);
      setUser(result.user!);
      navigate('/dashboard');
    }
    return { error: result.error || null };
  }, [navigate]);

  const signOut = useCallback(async () => {
    localStorage.removeItem('token');
    setUser(null);
    navigate('/');
  }, [navigate]);

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
