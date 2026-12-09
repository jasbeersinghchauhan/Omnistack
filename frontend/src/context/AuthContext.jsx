import { useEffect, useState, useCallback } from "react";
import { authApi } from "../api/auth.api";
import { tokenStorage } from "../api/axios";
import { AuthContext } from "./useAuth.js";

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => {
        const saved = localStorage.getItem("user");
        return saved ? JSON.parse(saved) : null;
    });
    const [loading, setLoading] = useState(() => Boolean(tokenStorage.getRefreshToken()));

    const clearSession = useCallback(() => {
        tokenStorage.clear();
        setUser(null);
    }, []);

    useEffect(() => {
        const refreshToken = tokenStorage.getRefreshToken();
        if (!refreshToken) return;

        authApi
            .refresh(refreshToken)
            .then(({ accessToken, refreshToken: nextRefresh }) => {
                tokenStorage.setAccessToken(accessToken);
                tokenStorage.setRefreshToken(nextRefresh);
            })
            .catch(() => {
                clearSession();
            })
            .finally(() => {
                setLoading(false);
            });
    }, [clearSession]);

    useEffect(() => {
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

    const promoteToSeller = async () => {
        const refreshToken = tokenStorage.getRefreshToken();
        if (refreshToken) {
            try {
                const { accessToken, refreshToken: nextRefresh } =
                    await authApi.refresh(refreshToken);
                tokenStorage.setAccessToken(accessToken);
                tokenStorage.setRefreshToken(nextRefresh);
            } catch {
                // Keep existing session if refresh fails
            }
        }
        setUser((prev) => {
            if (!prev || prev.role !== "customer") return prev;
            const updated = { ...prev, role: "seller" };
            localStorage.setItem("user", JSON.stringify(updated));
            return updated;
        });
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
        <AuthContext
            value={{
                user,
                loading,
                isAuthenticated: Boolean(user),
                login,
                logout,
                promoteToSeller,
            }}
        >
            {children}
        </AuthContext>
    );
}