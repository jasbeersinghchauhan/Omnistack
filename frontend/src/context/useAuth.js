import { createContext, use } from "react";

export const AuthContext = createContext(null);

export function useAuth() {
    const ctx = use(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
    return ctx;
}