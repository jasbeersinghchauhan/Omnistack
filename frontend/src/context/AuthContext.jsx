import { createContext, use, useEffect, useState, useCallback } from "react";
import { authApi } from "../api/auth.api";
import { tokenStorage } from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        const saved = localStorage.getItem("user");
        return saved ? JSON.parse(saved) : null;
    });
    const [loading, setLoading] = useState(true);

    const clearSession = useCallback(() => {
        tokenStorage.clear();
        setUser(null);
    }, []);

    useEffect(() => {
        const bootstrap = async () => {
            const refreshToken = tokenStorage.getRefreshToken();
            if (!refreshToken) {
                setLoading(false);
                return;
            }
            try {
                const { accessToken, refreshToken: nextRefresh } =
                    await authApi.refresh(refreshToken);
                tokenStorage.setAccessToken(accessToken);
                tokenStorage.setRefreshToken(nextRefresh);
            } catch {
                clearSession();
            } finally {
                setLoading(false);
            }
        };

        bootstrap();
        window.addEventListener("auth:logout", clearSession);
        return () => window.removeEventListener("auth:logout", clearSession);
    }, [clearSession]);

    const login = async (email, password) => {
        const data = await authApi.login({ email, password });
        tokenStorage.setAccessToken(data.accessToken);
        tokenStorage.setRefreshToken(data.refreshToken);
        localStorage.setItem("user", JSON.stringify(data.user));
        setUser(data.user);
        return data.user;
    };

    const logout = async () => {
        const refreshToken = tokenStorage.getRefreshToken();
        try {
            if (refreshToken) await authApi.logout(refreshToken);
        } finally {
            clearSession();
        }
    };

    return (
        <AuthContext value={{ user, loading, isAuthenticated: Boolean(user), login, logout }}>
            {children}
        </AuthContext>
    );
}

export function useAuth() {
    const ctx = use(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
    return ctx;
}