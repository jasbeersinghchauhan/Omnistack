import { AppError } from "../../utils/appError.js";
import { validateUuid } from "../categories/category.validator.js";

const DEFAULT_PLACEHOLDER_IMAGE = "https://placehold.co/400x400/dc2626/ffffff?text=OmniStock";

export const validateCreateProduct = (body = {}) => {
    const categoryId = validateUuid(body?.categoryId, "categoryId");
    const productName = body?.productName?.trim();
    const brand = body?.brand?.trim();
    const description = body?.description?.trim();
    const imageLink = body?.imageLink?.trim() || DEFAULT_PLACEHOLDER_IMAGE;

    if (!productName || productName.length < 2 || productName.length > 150) {
        throw new AppError("Product name must be between 2 and 150 characters", 400);
    }
    if (!brand || brand.length < 1 || brand.length > 80) {
        throw new AppError("Brand is required (1–80 characters)", 400);
    }
    if (!description || description.length < 4 || description.length > 1000) {
        throw new AppError("Description must be between 4 and 1000 characters", 400);
    }

    return { categoryId, productName, brand, description, imageLink };
};

export const validateUpdateProduct = (body = {}) => {
    const updates = {};

    if (body?.categoryId !== undefined) {
        updates.categoryId = validateUuid(body.categoryId, "categoryId");
    }
    if (body?.productName !== undefined) {
        const val = body.productName.trim();
        if (val.length < 2 || val.length > 150) {
            throw new AppError("Product name must be between 2 and 150 characters", 400);
        }
        updates.productName = val;
    }
    if (body?.brand !== undefined) {
        const val = body.brand.trim();
        if (val.length < 1 || val.length > 80) {
            throw new AppError("Brand must be between 1 and 80 characters", 400);
        }
        updates.brand = val;
    }
    if (body?.description !== undefined) {
        const val = body.description.trim();
        if (val.length < 4 || val.length > 1000) {
            throw new AppError("Description must be between 4 and 1000 characters", 400);
        }
        updates.description = val;
    }
    if (body?.imageLink !== undefined) {
        updates.imageLink = body.imageLink.trim() || DEFAULT_PLACEHOLDER_IMAGE;
    }

    if (Object.keys(updates).length === 0) {
        throw new AppError("No valid fields provided for update", 400);
    }

    return updates;
};