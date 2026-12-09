import { apiV1 } from "./axios";

export const discoveryApi = {
    search: (params) => apiV1.get("/discovery/search", { params }).then((r) => r.data),
    getStore: (sellerId, params = {}) =>
        apiV1.get(`/discovery/stores/${sellerId}`, { params }).then((r) => r.data),
    recalculateIcs: () => apiV1.post("/discovery/recalculate-ics").then((r) => r.data),
};

export const catalogApi = {
    getCategories: () => apiV1.get("/categories").then((r) => r.data.categories),
    createCategory: (payload) => apiV1.post("/categories", payload).then((r) => r.data),
    deleteCategory: (categoryId) => apiV1.delete(`/categories/${categoryId}`).then((r) => r.data),

    getProducts: (params = {}) => apiV1.get("/products", { params }).then((r) => r.data.products),
    createProduct: (payload) => apiV1.post("/products", payload).then((r) => r.data),
    deleteProduct: (productId) => apiV1.delete(`/products/${productId}`).then((r) => r.data),
};

export const catalogRequestApi = {
    submit: (payload) => apiV1.post("/catalog-requests", payload).then((r) => r.data),
    getMine: () => apiV1.get("/catalog-requests/mine").then((r) => r.data.requests),
    getAll: (status) =>
        apiV1.get("/catalog-requests", { params: status ? { status } : {} }).then((r) => r.data.requests),
    review: (requestId, payload) =>
        apiV1.patch(`/catalog-requests/${requestId}/review`, payload).then((r) => r.data),
};

export const sellerApi = {
    onboard: (payload) => apiV1.post("/sellers/onboard", payload).then((r) => r.data),
    getMe: () => apiV1.get("/sellers/me").then((r) => r.data.seller),
    updateMe: (payload) => apiV1.patch("/sellers/me", payload).then((r) => r.data),
    setPresence: (isOpen) => apiV1.patch("/sellers/me/presence", { isOpen }).then((r) => r.data),
    getAll: () => apiV1.get("/sellers").then((r) => r.data.sellers),
    setVerified: (sellerId, verified) =>
        apiV1.patch(`/sellers/${sellerId}/verify`, { verified }).then((r) => r.data),
};

export const inventoryApi = {
    getMine: () => apiV1.get("/inventory/me").then((r) => r.data.inventory),
    addItem: (payload) => apiV1.post("/inventory", payload).then((r) => r.data),
    updateItem: (sellerProductId, payload) =>
        apiV1.patch(`/inventory/${sellerProductId}`, payload).then((r) => r.data),
    confirmFreshness: (sellerProductId) =>
        apiV1.post(`/inventory/${sellerProductId}/confirm`).then((r) => r.data),
    getHistory: (sellerProductId) =>
        apiV1.get(`/inventory/${sellerProductId}/history`).then((r) => r.data.history),
};