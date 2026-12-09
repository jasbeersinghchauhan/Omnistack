import { AppError } from "../../utils/appError.js";
import { validateUuid } from "../categories/category.validator.js";

export const validateDiscoverySearch = (queryParams = {}) => {
    const q = queryParams.q?.toString().trim() || "";
    const categoryId = queryParams.categoryId
        ? validateUuid(queryParams.categoryId.toString(), "categoryId")
        : null;

    const hasLat = queryParams.lat !== undefined && queryParams.lat !== "";
    const hasLng = queryParams.lng !== undefined && queryParams.lng !== "";

    if (hasLat !== hasLng) {
        throw new AppError("Both lat and lng must be provided together for location search", 400);
    }

    let lat = null;
    let lng = null;
    if (hasLat && hasLng) {
        lat = Number(queryParams.lat);
        lng = Number(queryParams.lng);
        if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
            throw new AppError("lat must be a valid latitude between -90 and 90", 400);
        }
        if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
            throw new AppError("lng must be a valid longitude between -180 and 180", 400);
        }
    }

    const radiusKm = queryParams.radiusKm !== undefined ? Number(queryParams.radiusKm) : 10;
    if (!Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > 100) {
        throw new AppError("radiusKm must be between 0.1 and 100 km", 400);
    }

    const minIcs = queryParams.minIcs !== undefined ? Number(queryParams.minIcs) : 25;
    if (!Number.isFinite(minIcs) || minIcs < 25 || minIcs > 100) {
        throw new AppError("minIcs must be between 25 and 100", 400);
    }

    const sortBy = queryParams.sortBy?.toString() || "ics";
    if (!["ics", "distance", "price_asc"].includes(sortBy)) {
        throw new AppError("sortBy must be one of: ics, distance, price_asc", 400);
    }

    const includeClosed = queryParams.includeClosed === "true";

    const limit = queryParams.limit !== undefined ? Number(queryParams.limit) : 30;
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw new AppError("limit must be an integer between 1 and 100", 400);
    }

    return {
        q,
        categoryId,
        lat,
        lng,
        radiusKm,
        minIcs,
        sortBy,
        includeClosed,
        limit,
    };
};