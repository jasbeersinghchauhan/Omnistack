import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";

export const api = axios.create({
    baseURL: API_URL,
    headers: { "Content-Type": "application/json" },
});

let inMemoryAccessToken = null;

export const tokenStorage = {
    getAccessToken: () => inMemoryAccessToken,
    setAccessToken: (token) => {
        inMemoryAccessToken = token;
    },
    getRefreshToken: () => localStorage.getItem("refreshToken"),
    setRefreshToken: (token) => {
        if (token) localStorage.setItem("refreshToken", token);
        else localStorage.removeItem("refreshToken");
    },
    clear: () => {
        inMemoryAccessToken = null;
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
    },
};

api.interceptors.request.use((config) => {
    const token = tokenStorage.getAccessToken();
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, newToken = null) => {
    failedQueue.forEach(({ resolve, reject }) => {
        if (error) reject(error);
        else resolve(newToken);
    });
    failedQueue = [];
};

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const isAuthRoute = originalRequest?.url?.includes("/auth/");

        if (error.response?.status !== 401 || originalRequest._retry || isAuthRoute) {
            return Promise.reject(error);
        }

        const refreshToken = tokenStorage.getRefreshToken();
        if (!refreshToken) {
            tokenStorage.clear();
            window.dispatchEvent(new Event("auth:logout"));
            return Promise.reject(error);
        }

        if (isRefreshing) {
            return new Promise((resolve, reject) => {
                failedQueue.push({ resolve, reject });
            }).then((newToken) => {
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
                return api(originalRequest);
            });
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
            const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
            tokenStorage.setAccessToken(data.accessToken);
            tokenStorage.setRefreshToken(data.refreshToken);

            processQueue(null, data.accessToken);
            originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
            return api(originalRequest);
        } catch (refreshError) {
            processQueue(refreshError, null);
            tokenStorage.clear();
            window.dispatchEvent(new Event("auth:logout"));
            return Promise.reject(refreshError);
        } finally {
            isRefreshing = false;
        }
    }
);