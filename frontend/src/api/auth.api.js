import { apiV1 } from "./axios";

export const authApi = {
    register: (payload) => apiV1.post("/auth/register", payload).then((r) => r.data),
    login: (payload) => apiV1.post("/auth/login", payload).then((r) => r.data),
    logout: (refreshToken) => apiV1.post("/auth/logout", { refreshToken }).then((r) => r.data),
    refresh: (refreshToken) => apiV1.post("/auth/refresh", { refreshToken }).then((r) => r.data),
    verifyEmail: (token) => apiV1.post("/auth/verify-email", { token }).then((r) => r.data),
    resendVerification: (email) =>
        apiV1.post("/auth/resend-verification", { email }).then((r) => r.data),
    forgotPassword: (email) => apiV1.post("/auth/forgot-password", { email }).then((r) => r.data),
    validateResetToken: (token) =>
        apiV1.post("/auth/validate-reset-token", { token }).then((r) => r.data),
    resetPassword: (token, newPassword) =>
        apiV1.post("/auth/reset-password", { token, newPassword }).then((r) => r.data),
};

export const getErrorMessage = (err) =>
    err?.response?.data?.message || err?.message || "Something went wrong";