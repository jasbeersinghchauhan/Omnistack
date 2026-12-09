import { api } from "./axios";

export const discoveryApi = {
    search: (params) => api.get("/discovery/search", { params }).then((r) => r.data),
    getStore: (sellerId, params = {}) =>
        api.get(`/discovery/stores/${sellerId}`, { params }).then((r) => r.data),
    recalculateIcs: () => api.post("/discovery/recalculate-ics").then((r) => r.data),
};

export const catalogApi = {
    getCategories: () => api.get("/categories").then((r) => r.data.categories),
    createCategory: (payload) => api.post("/categories", payload).then((r) => r.data),
    deleteCategory: (categoryId) => api.delete(`/categories/${categoryId}`).then((r) => r.data),

    getProducts: (params = {}) => api.get("/products", { params }).then((r) => r.data.products),
    createProduct: (payload) => api.post("/products", payload).then((r) => r.data),
    deleteProduct: (productId) => api.delete(`/products/${productId}`).then((r) => r.data),
};

export const catalogRequestApi = {
    submit: (payload) => api.post("/catalog-requests", payload).then((r) => r.data),
    getMine: () => api.get("/catalog-requests/mine").then((r) => r.data.requests),
    getAll: (status) =>
        api.get("/catalog-requests", { params: status ? { status } : {} }).then((r) => r.data.requests),
    review: (requestId, payload) =>
        api.patch(`/catalog-requests/${requestId}/review`, payload).then((r) => r.data),
};

export const sellerApi = {
    onboard: (payload) => api.post("/sellers/onboard", payload).then((r) => r.data),
    getMe: () => api.get("/sellers/me").then((r) => r.data.seller),
    updateMe: (payload) => api.patch("/sellers/me", payload).then((r) => r.data),
    setPresence: (isOpen) => api.patch("/sellers/me/presence", { isOpen }).then((r) => r.data),
    getAll: () => api.get("/sellers").then((r) => r.data.sellers),
    setVerified: (sellerId, verified) =>
        api.patch(`/sellers/${sellerId}/verify`, { verified }).then((r) => r.data),
};

export const inventoryApi = {
    getMine: () => api.get("/inventory/me").then((r) => r.data.inventory),
    addItem: (payload) => api.post("/inventory", payload).then((r) => r.data),
    updateItem: (sellerProductId, payload) =>
        api.patch(`/inventory/${sellerProductId}`, payload).then((r) => r.data),
    confirmFreshness: (sellerProductId) =>
        api.post(`/inventory/${sellerProductId}/confirm`).then((r) => r.data),
    getHistory: (sellerProductId) =>
        api.get(`/inventory/${sellerProductId}/history`).then((r) => r.data.history),
};