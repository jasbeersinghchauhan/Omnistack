import { query } from "../../config/db.js";
import { AppError } from "../../utils/appError.js";
import valkey from "../../infrastructure/valkey/valkey.js";
import {
    SQL_EFFECTIVE_ICS_EXPR,
    SQL_FRESHNESS_PCT_EXPR,
} from "../ics/ics.service.js";

const DISCOVERY_CACHE_TTL = 30; // seconds

const buildCacheKey = (params) => {
    const roundedLat = params.lat !== null ? params.lat.toFixed(3) : "none";
    const roundedLng = params.lng !== null ? params.lng.toFixed(3) : "none";
    return `discovery:q=${params.q.toLowerCase()}:cat=${params.categoryId || "all"}:lat=${roundedLat}:lng=${roundedLng}:r=${params.radiusKm}:ics=${params.minIcs}:sort=${params.sortBy}:closed=${params.includeClosed}:lim=${params.limit}`;
};

export const searchNearbyInventory = async (params) => {
    const cacheKey = buildCacheKey(params);

    if (valkey.status === "ready") {
        try {
            const cached = await valkey.get(cacheKey);
            if (cached) {
                return JSON.parse(cached);
            }
        } catch {
            // Fail-open on cache read errors
        }
    }

    const sqlParams = [];
    const conditions = [
        "sp.is_active = TRUE",
        "s.is_active = TRUE",
        "sp.stock_quantity > 0",
    ];

    if (!params.includeClosed) {
        conditions.push("COALESCE(pr.is_open, FALSE) = TRUE");
    }

    if (params.q) {
        sqlParams.push(`%${params.q}%`);
        const idx = sqlParams.length;
        conditions.push(
            `(p.product_name ILIKE $${idx} OR p.brand ILIKE $${idx} OR p.description ILIKE $${idx} OR c.category_name ILIKE $${idx})`
        );
    }

    if (params.categoryId) {
        sqlParams.push(params.categoryId);
        conditions.push(`p.category_id = $${sqlParams.length}`);
    }

    let distanceSelect = "NULL::NUMERIC AS distance_meters, NULL::NUMERIC AS distance_km";
    if (params.lat !== null && params.lng !== null) {
        sqlParams.push(params.lng);
        const lngIdx = sqlParams.length;
        sqlParams.push(params.lat);
        const latIdx = sqlParams.length;
        sqlParams.push(params.radiusKm * 1000);
        const radiusMetersIdx = sqlParams.length;

        const userPoint = `ST_SetSRID(ST_MakePoint($${lngIdx}, $${latIdx}), 4326)::geography`;
        conditions.push(`ST_DWithin(s.coordinates, ${userPoint}, $${radiusMetersIdx})`);

        distanceSelect = `
            ROUND(ST_Distance(s.coordinates, ${userPoint})::NUMERIC, 1) AS distance_meters,
            ROUND((ST_Distance(s.coordinates, ${userPoint}) / 1000.0)::NUMERIC, 2) AS distance_km
        `;
    }

    sqlParams.push(params.minIcs);
    const minIcsIdx = sqlParams.length;

    sqlParams.push(params.limit);
    const limitIdx = sqlParams.length;

    const orderByClause =
        params.sortBy === "distance" && params.lat !== null
            ? "distance_meters ASC NULLS LAST, effective_ics DESC, price ASC"
            : params.sortBy === "price_asc"
                ? "price ASC, effective_ics DESC, distance_meters ASC NULLS LAST"
                : "effective_ics DESC, distance_meters ASC NULLS LAST, price ASC";

    const rows = await query(
        `WITH scored_listings AS (
            SELECT
                sp.seller_product_id,
                sp.price,
                sp.currency_code,
                sp.stock_quantity,
                sp.last_verified_at,
                ROUND((EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - sp.last_verified_at)) / 3600.0)::NUMERIC, 1) AS age_hours,
                ${SQL_EFFECTIVE_ICS_EXPR} AS effective_ics,
                ${SQL_FRESHNESS_PCT_EXPR} AS freshness_pct,

                p.product_id,
                p.product_name,
                p.brand,
                p.description,
                p.image_link,

                c.category_id,
                c.category_name,
                c.decay_half_life_hours,

                s.seller_id,
                s.store_name,
                s.digipin,
                s.address_text,
                s.seller_confidence,
                s.verified AS store_verified,
                ST_Y(s.coordinates::geometry) AS latitude,
                ST_X(s.coordinates::geometry) AS longitude,
                COALESCE(pr.is_open, FALSE) AS is_open,
                pr.last_seen,

                ${distanceSelect}
            FROM seller_products sp
            JOIN product p ON p.product_id = sp.product_id
            JOIN category c ON c.category_id = p.category_id
            JOIN seller s ON s.seller_id = sp.seller_id
            LEFT JOIN presence pr ON pr.seller_id = s.seller_id
            WHERE ${conditions.join(" AND ")}
        )
        SELECT *
        FROM scored_listings
        WHERE effective_ics >= $${minIcsIdx}
        ORDER BY ${orderByClause}
        LIMIT $${limitIdx}`,
        sqlParams
    );

    const payload = {
        count: rows.length,
        filters: {
            q: params.q,
            categoryId: params.categoryId,
            lat: params.lat,
            lng: params.lng,
            radiusKm: params.lat !== null ? params.radiusKm : null,
            minIcs: params.minIcs,
            sortBy: params.sortBy,
        },
        results: rows,
    };

    if (valkey.status === "ready") {
        try {
            await valkey.set(cacheKey, JSON.stringify(payload), "EX", DISCOVERY_CACHE_TTL);
        } catch {
            // Fail-open on cache write errors
        }
    }

    return payload;
};

export const getPublicStoreProfile = async (sellerId, { lat = null, lng = null } = {}) => {
    const params = [sellerId];
    let distanceExpr = "NULL::NUMERIC AS distance_km";

    if (lat !== null && lng !== null) {
        params.push(lng, lat);
        distanceExpr = `ROUND((ST_Distance(s.coordinates, ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography) / 1000.0)::NUMERIC, 2) AS distance_km`;
    }

    const [store] = await query(
        `SELECT s.seller_id, s.store_name, s.digipin, s.address_text,
                ST_Y(s.coordinates::geometry) AS latitude,
                ST_X(s.coordinates::geometry) AS longitude,
                s.seller_confidence, s.verified AS store_verified,
                COALESCE(pr.is_open, FALSE) AS is_open, pr.last_seen,
                ${distanceExpr}
         FROM seller s
         LEFT JOIN presence pr ON pr.seller_id = s.seller_id
         WHERE s.seller_id = $1 AND s.is_active = TRUE`,
        params
    );

    if (!store) {
        throw new AppError("Store not found", 404);
    }

    const inventory = await query(
        `SELECT * FROM (
            SELECT sp.seller_product_id, sp.price, sp.currency_code, sp.stock_quantity,
                   sp.last_verified_at,
                   ${SQL_EFFECTIVE_ICS_EXPR} AS effective_ics,
                   ${SQL_FRESHNESS_PCT_EXPR} AS freshness_pct,
                   p.product_id, p.product_name, p.brand, p.description, p.image_link,
                   c.category_id, c.category_name, c.decay_half_life_hours
            FROM seller_products sp
            JOIN product p ON p.product_id = sp.product_id
            JOIN category c ON c.category_id = p.category_id
            JOIN seller s ON s.seller_id = sp.seller_id
            WHERE sp.seller_id = $1
              AND sp.is_active = TRUE
              AND sp.stock_quantity > 0
         ) sub
         WHERE effective_ics >= 25
         ORDER BY effective_ics DESC, product_name ASC`,
        [sellerId]
    );

    return { store, inventory };
};