import { query } from "../../config/db.js";

export const ICS_ELIGIBILITY_THRESHOLD = 25;
export const DECAY_SHAPE_EXPONENT = 1.5;

/**
 * Computes non-linear freshness factor in [0, 1].
 * Starts with a gentle slope (derivative = 0 at t = 0) and accelerates as age_hours grows.
 */
export const calculateFreshnessFactor = (ageHours, halfLifeHours) => {
    const safeAge = Math.max(0, Number(ageHours) || 0);
    const safeHalfLife = Math.max(0.1, Number(halfLifeHours) || 72);
    const ratio = safeAge / safeHalfLife;
    return Math.exp(-Math.LN2 * Math.pow(ratio, DECAY_SHAPE_EXPONENT));
};

/**
 * Computes integer ICS in [0, 100] combining seller reliability and non-linear freshness.
 */
export const calculateIcs = ({ sellerConfidence = 75, ageHours = 0, halfLifeHours = 72 }) => {
    const confidence = Math.min(100, Math.max(0, Number(sellerConfidence) || 0));
    const freshness = calculateFreshnessFactor(ageHours, halfLifeHours);
    return Math.round(confidence * freshness);
};

/**
 * Reusable PostgreSQL expression computing real-time ICS directly inside queries
 * so search results never serve stale scores between BullMQ worker runs.
 */
export const SQL_EFFECTIVE_ICS_EXPR = `
    ROUND(
        s.seller_confidence * EXP(
            -LN(2) * POWER(
                GREATEST(0, EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - sp.last_verified_at)) / 3600.0)
                / GREATEST(0.1, c.decay_half_life_hours),
                1.5
            )
        )
    )::SMALLINT
`;

export const SQL_FRESHNESS_PCT_EXPR = `
    ROUND(
        (100.0 * EXP(
            -LN(2) * POWER(
                GREATEST(0, EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - sp.last_verified_at)) / 3600.0)
                / GREATEST(0.1, c.decay_half_life_hours),
                1.5
            )
        ))::NUMERIC,
        1
    )
`;

/**
 * Batch-recalculates persisted inventory_confidence_score values for all active listings.
 */
export const recalculateAllInventoryScores = async () => {
    const updatedRows = await query(
        `WITH computed AS (
            SELECT sp.seller_product_id,
                   ${SQL_EFFECTIVE_ICS_EXPR} AS next_ics
            FROM seller_products sp
            JOIN seller s ON s.seller_id = sp.seller_id
            JOIN product p ON p.product_id = sp.product_id
            JOIN category c ON c.category_id = p.category_id
            WHERE sp.is_active = TRUE
        )
        UPDATE seller_products sp
        SET inventory_confidence_score = computed.next_ics
        FROM computed
        WHERE sp.seller_product_id = computed.seller_product_id
          AND sp.inventory_confidence_score IS DISTINCT FROM computed.next_ics
        RETURNING sp.seller_product_id, sp.inventory_confidence_score`
    );

    return {
        updatedCount: updatedRows.length,
        ranAt: new Date().toISOString(),
    };
};