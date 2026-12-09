import { useEffect, useState, useCallback } from "react";
import { authApi } from "../api/auth.api";
import { tokenStorage, refreshSessionOnce } from "../api/axios";
import { AuthContext } from "./useAuth";

export function AuthProvider({ children }) {
    const [user, setUser] = useState(() => tokenStorage.getUser());
    const [loading, setLoading] = useState(() => Boolean(tokenStorage.getRefreshToken()));

    const clearSession = useCallback(() => {
        tokenStorage.clear();
        setUser(null);
    }, []);

    useEffect(() => {
        if (!tokenStorage.getRefreshToken()) return;

        let active = true;

        refreshSessionOnce()
            .catch(() => {
                if (active) clearSession();
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [clearSession]);

    useEffect(() => {
        window.addEventListener("auth:logout", clearSession);
        return () => window.removeEventListener("auth:logout", clearSession);
    }, [clearSession]);

    const login = async (email, password) => {
        const data = await authApi.login({ email, password });
        tokenStorage.setAccessToken(data.accessToken);
        tokenStorage.setRefreshToken(data.refreshToken);
        tokenStorage.setUser(data.user);
        setUser(data.user);
        return data.user;
    };

    const promoteToSeller = async () => {
        if (tokenStorage.getRefreshToken()) {
            try {
                await refreshSessionOnce();
            } catch {
                // Keep existing session if refresh fails
            }
        }
        setUser((prev) => {
            if (!prev || prev.role !== "customer") return prev;
            const updated = { ...prev, role: "seller" };
            tokenStorage.setUser(updated);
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