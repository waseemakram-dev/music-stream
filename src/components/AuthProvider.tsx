"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInAnonymously,
  signOut,
  type User,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

interface AuthContextValue {
  user: User | null;
  displayName: string;
  setDisplayName: (name: string) => void;
  loading: boolean;
  isRegistered: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  displayName: "Guest",
  setDisplayName: () => undefined,
  loading: true,
  isRegistered: false,
  logout: async () => undefined,
});

function randomGuestName() {
  return `Guest-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayNameState] = useState("Guest");

  useEffect(() => {
    const stored = localStorage.getItem("stream-display-name");
    const name = stored || randomGuestName();
    if (!stored) localStorage.setItem("stream-display-name", name);
    queueMicrotask(() => setDisplayNameState(name));
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      if (u && !u.isAnonymous && u.displayName) {
        setDisplayNameState(u.displayName);
        localStorage.setItem("stream-display-name", u.displayName);
      }
      if (!u) signInAnonymously(auth).catch(() => undefined);
    });
    return unsub;
  }, []);

  const setDisplayName = (name: string) => {
    const clean = name.trim().slice(0, 24) || randomGuestName();
    localStorage.setItem("stream-display-name", clean);
    setDisplayNameState(clean);
  };

  const logout = async () => {
    setLoading(true);
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        displayName,
        setDisplayName,
        loading,
        isRegistered: !!user && !user.isAnonymous,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
