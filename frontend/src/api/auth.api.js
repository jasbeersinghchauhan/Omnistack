import { api } from "./axios";

export const authApi = {
    register: (payload) => api.post("/auth/register", payload).then((r) => r.data),
    login: (payload) => api.post("/auth/login", payload).then((r) => r.data),
    logout: (refreshToken) => api.post("/auth/logout", { refreshToken }).then((r) => r.data),
    refresh: (refreshToken) => api.post("/auth/refresh", { refreshToken }).then((r) => r.data),
    verifyEmail: (token) => api.post("/auth/verify-email", { token }).then((r) => r.data),
    resendVerification: (email) =>
        api.post("/auth/resend-verification", { email }).then((r) => r.data),
    forgotPassword: (email) => api.post("/auth/forgot-password", { email }).then((r) => r.data),
    validateResetToken: (token) =>
        api.post("/auth/validate-reset-token", { token }).then((r) => r.data),
    resetPassword: (token, newPassword) =>
        api.post("/auth/reset-password", { token, newPassword }).then((r) => r.data),
};

export const getErrorMessage = (err) =>
    err?.response?.data?.message || err?.message || "Something went wrong";