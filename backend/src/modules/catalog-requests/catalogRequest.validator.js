import { AppError } from "../../utils/appError.js";
import { validateUuid } from "../categories/category.validator.js";

const DEFAULT_PLACEHOLDER_IMAGE = "https://placehold.co/400x400/dc2626/ffffff?text=Quickfind";

export const validateCreateCatalogRequest = (body = {}) => {
    const requestType = body?.requestType;
    if (requestType !== "category" && requestType !== "product") {
        throw new AppError("requestType must be either 'category' or 'product'", 400);
    }

    if (requestType === "category") {
        const proposedCategoryName = body?.proposedCategoryName?.trim();
        if (!proposedCategoryName || proposedCategoryName.length < 2 || proposedCategoryName.length > 80) {
            throw new AppError("proposedCategoryName must be between 2 and 80 characters", 400);
        }
        return { requestType, proposedCategoryName };
    }

    const categoryId = validateUuid(body?.categoryId, "categoryId");
    const productName = body?.productName?.trim();
    const brand = body?.brand?.trim();
    const description = body?.description?.trim();
    const imageLink = body?.imageLink?.trim() || DEFAULT_PLACEHOLDER_IMAGE;

    if (!productName || productName.length < 2 || productName.length > 150) {
        throw new AppError("productName must be between 2 and 150 characters", 400);
    }
    if (!brand || brand.length < 1 || brand.length > 80) {
        throw new AppError("brand is required (1–80 characters)", 400);
    }
    if (!description || description.length < 4 || description.length > 1000) {
        throw new AppError("description must be between 4 and 1000 characters", 400);
    }

    return {
        requestType,
        categoryId,
        productName,
        brand,
        description,
        imageLink,
    };
};

export const validateReviewCatalogRequest = (body = {}) => {
    const status = body?.status;
    if (status !== "approved" && status !== "rejected") {
        throw new AppError("status must be 'approved' or 'rejected'", 400);
    }

    const adminNotes = body?.adminNotes?.trim() || null;
    const decayHalfLifeHours =
        body?.decayHalfLifeHours !== undefined ? Number(body.decayHalfLifeHours) : 72;

    if (!Number.isFinite(decayHalfLifeHours) || decayHalfLifeHours <= 0 || decayHalfLifeHours > 8760) {
        throw new AppError("decayHalfLifeHours must be between 0.1 and 8760 hours", 400);
    }

    return { status, adminNotes, decayHalfLifeHours };
};