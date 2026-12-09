import { AppError } from "../../utils/appError.js";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const validateUuid = (id, label = "ID") => {
    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
        throw new AppError(`Invalid ${label} format`, 400);
    }
    return id;
};

export const validateCreateCategory = (body = {}) => {
    const categoryName = body?.categoryName?.trim();
    if (!categoryName || categoryName.length < 2 || categoryName.length > 80) {
        throw new AppError("Category name must be between 2 and 80 characters", 400);
    }

    const halfLife = body?.decayHalfLifeHours !== undefined ? Number(body.decayHalfLifeHours) : 72;
    if (!Number.isFinite(halfLife) || halfLife <= 0 || halfLife > 8760) {
        throw new AppError("decayHalfLifeHours must be between 0.1 and 8760 hours", 400);
    }

    return { categoryName, decayHalfLifeHours: halfLife };
};

export const validateUpdateCategory = (body = {}) => {
    const updates = {};

    if (body?.categoryName !== undefined) {
        const name = body.categoryName.trim();
        if (name.length < 2 || name.length > 80) {
            throw new AppError("Category name must be between 2 and 80 characters", 400);
        }
        updates.categoryName = name;
    }

    if (body?.decayHalfLifeHours !== undefined) {
        const halfLife = Number(body.decayHalfLifeHours);
        if (!Number.isFinite(halfLife) || halfLife <= 0 || halfLife > 8760) {
            throw new AppError("decayHalfLifeHours must be between 0.1 and 8760 hours", 400);
        }
        updates.decayHalfLifeHours = halfLife;
    }

    if (Object.keys(updates).length === 0) {
        throw new AppError("At least one field (categoryName or decayHalfLifeHours) is required", 400);
    }

    return updates;
};