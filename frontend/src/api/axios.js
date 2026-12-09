import axios from "axios";

const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:3000")
    .replace(/\/api\/v\d+\/?$/i, "")
    .replace(/\/+$/, "");

export const api = axios.create({
    baseURL: API_ORIGIN,
    headers: { "Content-Type": "application/json" },
});

export const apiVersion = (version) => {
    const prefix = `/api/${version}`;
    return {
        get: (url, config) => api.get(`${prefix}${url}`, config),
        post: (url, data, config) => api.post(`${prefix}${url}`, data, config),
        put: (url, data, config) => api.put(`${prefix}${url}`, data, config),
        patch: (url, data, config) => api.patch(`${prefix}${url}`, data, config),
        delete: (url, config) => api.delete(`${prefix}${url}`, config),
    };
};

export const apiV1 = apiVersion("v1");
export const apiV2 = apiVersion("v2");

let inMemoryAccessToken = null;

export const tokenStorage = {
    getAccessToken: () => inMemoryAccessToken,
    setAccessToken: (token) => {
        inMemoryAccessToken = token;
    },
    getRefreshToken: () => sessionStorage.getItem("refreshToken"),
    setRefreshToken: (token) => {
        if (token) sessionStorage.setItem("refreshToken", token);
        else sessionStorage.removeItem("refreshToken");
    },
    getUser: () => {
        const saved = sessionStorage.getItem("user");
        return saved ? JSON.parse(saved) : null;
    },
    setUser: (user) => {
        if (user) sessionStorage.setItem("user", JSON.stringify(user));
        else sessionStorage.removeItem("user");
    },
    clear: () => {
        inMemoryAccessToken = null;
        sessionStorage.removeItem("refreshToken");
        sessionStorage.removeItem("user");
    },
};

let activeRefreshPromise = null;

export const refreshSessionOnce = async () => {
    const refreshToken = tokenStorage.getRefreshToken();
    if (!refreshToken) {
        throw new Error("No refresh token available");
    }

    if (!activeRefreshPromise) {
        activeRefreshPromise = apiV1
            .post("/auth/refresh", { refreshToken })
            .then(({ data }) => {
                tokenStorage.setAccessToken(data.accessToken);
                tokenStorage.setRefreshToken(data.refreshToken);
                return data;
            })
            .finally(() => {
                activeRefreshPromise = null;
            });
    }

    return activeRefreshPromise;
};

api.interceptors.request.use((config) => {
    const token = tokenStorage.getAccessToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const isAuthRoute = originalRequest?.url?.includes("/auth/");

        if (error.response?.status !== 401 || originalRequest._retry || isAuthRoute) {
            return Promise.reject(error);
        }

        if (!tokenStorage.getRefreshToken()) {
            tokenStorage.clear();
            window.dispatchEvent(new Event("auth:logout"));
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            const { accessToken } = await refreshSessionOnce();
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return api(originalRequest);
        } catch (refreshError) {
            tokenStorage.clear();
            window.dispatchEvent(new Event("auth:logout"));
            return Promise.reject(refreshError);
        }
    }
);