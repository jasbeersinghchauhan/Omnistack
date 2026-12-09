import { AppError } from "../../utils/appError.js";
import { validateUuid } from "../categories/category.validator.js";

export const validateAddInventory = (body = {}) => {
    const productId = validateUuid(body?.productId, "productId");
    const price = Number(body?.price);
    const stockQuantity = Number(body?.stockQuantity);
    const currencyCode = (body?.currencyCode || "INR").trim().toUpperCase();

    if (!Number.isFinite(price) || price < 0 || price > 10000000) {
        throw new AppError("Price must be a valid non-negative number", 400);
    }
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0 || stockQuantity > 1000000) {
        throw new AppError("Stock quantity must be a non-negative integer", 400);
    }
    if (!/^[A-Z]{3}$/.test(currencyCode)) {
        throw new AppError("Currency code must be a 3-letter ISO code (e.g., INR)", 400);
    }

    return { productId, price, stockQuantity, currencyCode };
};

export const validateUpdateInventory = (body = {}) => {
    const updates = {};

    if (body?.price !== undefined) {
        const price = Number(body.price);
        if (!Number.isFinite(price) || price < 0 || price > 10000000) {
            throw new AppError("Price must be a valid non-negative number", 400);
        }
        updates.price = price;
    }

    if (body?.stockQuantity !== undefined) {
        const stockQuantity = Number(body.stockQuantity);
        if (!Number.isInteger(stockQuantity) || stockQuantity < 0 || stockQuantity > 1000000) {
            throw new AppError("Stock quantity must be a non-negative integer", 400);
        }
        updates.stockQuantity = stockQuantity;
    }

    if (body?.isActive !== undefined) {
        if (typeof body.isActive !== "boolean") {
            throw new AppError("isActive must be a boolean", 400);
        }
        updates.isActive = body.isActive;
    }

    if (Object.keys(updates).length === 0) {
        throw new AppError("Provide at least one field: price, stockQuantity, or isActive", 400);
    }

    return updates;
};