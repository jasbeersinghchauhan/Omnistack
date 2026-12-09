import { AppError } from "../../utils/appError.js";

const DIGIPIN_REGEX = /^[2-9CJKLMPFT]{10}$/;

const validateCoordinates = (latitude, longitude) => {
    const lat = Number(latitude);
    const lon = Number(longitude);

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
        throw new AppError("Latitude must be a valid number between -90 and 90", 400);
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
        throw new AppError("Longitude must be a valid number between -180 and 180", 400);
    }
    return { latitude: lat, longitude: lon };
};

export const validateOnboardSeller = (body = {}) => {
    const storeName = body?.storeName?.trim();
    if (!storeName || storeName.length < 2 || storeName.length > 120) {
        throw new AppError("Store name must be between 2 and 120 characters", 400);
    }

    const digipin = body?.digipin?.trim().toUpperCase();
    if (!digipin || !DIGIPIN_REGEX.test(digipin)) {
        throw new AppError(
            "DIGIPIN must be 10 characters using only 2-9 and C, J, K, L, M, P, F, T (e.g., 39J49LL8T4)",
            400
        );
    }

    const addressText = body?.addressText?.trim() || null;
    const { latitude, longitude } = validateCoordinates(body?.latitude, body?.longitude);

    return { storeName, digipin, addressText, latitude, longitude };
};

export const validateUpdateSeller = (body = {}) => {
    const updates = {};

    if (body?.storeName !== undefined) {
        const val = body.storeName.trim();
        if (val.length < 2 || val.length > 120) {
            throw new AppError("Store name must be between 2 and 120 characters", 400);
        }
        updates.storeName = val;
    }

    if (body?.digipin !== undefined) {
        const val = body.digipin.trim().toUpperCase();
        if (!DIGIPIN_REGEX.test(val)) {
            throw new AppError(
                "DIGIPIN must be 10 characters using only 2-9 and C, J, K, L, M, P, F, T",
                400
            );
        }
        updates.digipin = val;
    }

    if (body?.addressText !== undefined) {
        updates.addressText = body.addressText.trim() || null;
    }

    if (body?.latitude !== undefined || body?.longitude !== undefined) {
        if (body?.latitude === undefined || body?.longitude === undefined) {
            throw new AppError("Both latitude and longitude must be provided together", 400);
        }
        const coords = validateCoordinates(body.latitude, body.longitude);
        updates.latitude = coords.latitude;
        updates.longitude = coords.longitude;
    }

    if (Object.keys(updates).length === 0) {
        throw new AppError("No valid store fields provided for update", 400);
    }

    return updates;
};