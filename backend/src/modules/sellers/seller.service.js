import { pool, query } from "../../config/db.js";
import { AppError } from "../../utils/appError.js";

const SELLER_SELECT = `
    SELECT s.seller_id, s.user_id, s.store_name, s.digipin, s.address_text,
           ST_Y(s.coordinates::geometry) AS latitude,
           ST_X(s.coordinates::geometry) AS longitude,
           s.seller_confidence, s.verified, s.is_active,
           s.created_at, s.updated_at,
           COALESCE(p.is_open, FALSE) AS is_open,
           p.last_seen
    FROM seller s
    LEFT JOIN presence p ON p.seller_id = s.seller_id
`;

export const onboardSellerStore = async (
    userId,
    { storeName, digipin, addressText, latitude, longitude }
) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const existing = await query(
            `SELECT seller_id FROM seller WHERE user_id = $1`,
            [userId],
            client
        );
        if (existing.length > 0) {
            throw new AppError("You have already registered a store", 409);
        }

        // Promote customer to seller role upon store registration
        await query(
            `UPDATE users SET role = 'seller' WHERE user_id = $1 AND role = 'customer'`,
            [userId],
            client
        );

        // PostGIS ST_MakePoint takes (longitude, latitude)
        const [created] = await query(
            `INSERT INTO seller (user_id, store_name, digipin, address_text, coordinates, seller_confidence, verified)
             VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography, 75.00, TRUE)
             RETURNING seller_id`,
            [userId, storeName, digipin, addressText, longitude, latitude],
            client
        );

        await query(
            `INSERT INTO presence (seller_id, is_open, last_seen)
             VALUES ($1, TRUE, CURRENT_TIMESTAMP)`,
            [created.seller_id],
            client
        );

        await client.query("COMMIT");
        return getSellerByUserId(userId);
    } catch (err) {
        await client.query("ROLLBACK");
        if (err instanceof AppError) throw err;
        throw err;
    } finally {
        client.release();
    }
};

export const getSellerByUserId = async (userId) => {
    const [seller] = await query(`${SELLER_SELECT} WHERE s.user_id = $1`, [userId]);
    if (!seller) {
        throw new AppError("No store profile found for this account", 404);
    }
    return seller;
};

export const updateMyStore = async (userId, updates) => {
    const current = await getSellerByUserId(userId);

    const hasCoords = updates.latitude !== undefined && updates.longitude !== undefined;

    await query(
        `UPDATE seller
         SET store_name = COALESCE($1, store_name),
             digipin = COALESCE($2, digipin),
             address_text = COALESCE($3, address_text),
             coordinates = CASE
                 WHEN $4::boolean THEN ST_SetSRID(ST_MakePoint($5, $6), 4326)::geography
                 ELSE coordinates
             END
         WHERE seller_id = $7`,
        [
            updates.storeName ?? null,
            updates.digipin ?? null,
            updates.addressText ?? null,
            hasCoords,
            updates.longitude ?? 0,
            updates.latitude ?? 0,
            current.seller_id,
        ]
    );

    return getSellerByUserId(userId);
};

export const updateStorePresence = async (userId, isOpen) => {
    if (typeof isOpen !== "boolean") {
        throw new AppError("isOpen must be a boolean", 400);
    }
    const seller = await getSellerByUserId(userId);

    const [presence] = await query(
        `INSERT INTO presence (seller_id, is_open, last_seen)
         VALUES ($1, $2, CURRENT_TIMESTAMP)
         ON CONFLICT (seller_id)
         DO UPDATE SET is_open = EXCLUDED.is_open, last_seen = CURRENT_TIMESTAMP
         RETURNING seller_id, is_open, last_seen`,
        [seller.seller_id, isOpen]
    );
    return presence;
};

export const listAllSellers = async () => {
    return query(
        `SELECT s.seller_id, s.user_id, u.first_name, u.last_name, u.email,
                s.store_name, s.digipin, s.address_text,
                ST_Y(s.coordinates::geometry) AS latitude,
                ST_X(s.coordinates::geometry) AS longitude,
                s.seller_confidence, s.verified, s.is_active,
                COALESCE(p.is_open, FALSE) AS is_open, p.last_seen, s.created_at
         FROM seller s
         JOIN users u ON u.user_id = s.user_id
         LEFT JOIN presence p ON p.seller_id = s.seller_id
         ORDER BY s.created_at DESC`
    );
};

export const setSellerVerifiedStatus = async (sellerId, verified) => {
    if (typeof verified !== "boolean") {
        throw new AppError("verified must be a boolean", 400);
    }

    const [updated] = await query(
        `UPDATE seller
         SET verified = $1
         WHERE seller_id = $2
         RETURNING seller_id, store_name, verified, seller_confidence`,
        [verified, sellerId]
    );
    if (!updated) {
        throw new AppError("Seller store not found", 404);
    }
    return updated;
};