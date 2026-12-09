import { query } from "../../config/db.js";
import { AppError } from "../../utils/appError.js";
import { withAuditTransaction } from "../../utils/auditTransaction.js";
import { getSellerByUserId } from "../sellers/seller.service.js";

export const listSellerInventory = async (userId) => {
    const seller = await getSellerByUserId(userId);
    return query(
        `SELECT sp.seller_product_id, sp.seller_id, sp.product_id,
                p.product_name, p.brand, p.description, p.image_link,
                c.category_id, c.category_name, c.decay_half_life_hours,
                sp.price, sp.currency_code, sp.stock_quantity,
                sp.inventory_confidence_score, sp.last_verified_at,
                sp.is_active, sp.created_at, sp.updated_at
         FROM seller_products sp
         JOIN product p ON p.product_id = sp.product_id
         JOIN category c ON c.category_id = p.category_id
         WHERE sp.seller_id = $1
         ORDER BY sp.updated_at DESC`,
        [seller.seller_id]
    );
};

export const addSellerInventoryItem = async (
    userId,
    { productId, price, stockQuantity, currencyCode }
) => {
    const seller = await getSellerByUserId(userId);

    const [product] = await query(`SELECT product_id FROM product WHERE product_id = $1`, [
        productId,
    ]);
    if (!product) {
        throw new AppError("Product does not exist in centralized catalog", 404);
    }

    // Freshly verified inventory has 100% freshness, so initial ICS equals seller confidence (e.g., 75)
    const initialIcs = Math.round(Number(seller.seller_confidence));

    try {
        const [item] = await query(
            `INSERT INTO seller_products (
                seller_id, product_id, price, currency_code, stock_quantity,
                inventory_confidence_score, last_verified_at, is_active
             )
             VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP, TRUE)
             RETURNING *`,
            [seller.seller_id, productId, price, currencyCode, stockQuantity, initialIcs]
        );
        return item;
    } catch (err) {
        if (err.code === "23505") {
            throw new AppError("This product is already in your store inventory", 409);
        }
        throw err;
    }
};

export const updateSellerInventoryItem = async (userId, sellerProductId, updates) => {
    const seller = await getSellerByUserId(userId);
    const refreshedIcs = Math.round(Number(seller.seller_confidence));

    return withAuditTransaction(userId, async (client) => {
        const [existing] = await query(
            `SELECT seller_product_id FROM seller_products
             WHERE seller_product_id = $1 AND seller_id = $2
             FOR UPDATE`,
            [sellerProductId, seller.seller_id],
            client
        );
        if (!existing) {
            throw new AppError("Inventory item not found in your store", 404);
        }

        const [updated] = await query(
            `UPDATE seller_products
             SET price = COALESCE($1, price),
                 stock_quantity = COALESCE($2, stock_quantity),
                 is_active = COALESCE($3, is_active),
                 inventory_confidence_score = $4,
                 last_verified_at = CURRENT_TIMESTAMP
             WHERE seller_product_id = $5
             RETURNING *`,
            [
                updates.price ?? null,
                updates.stockQuantity ?? null,
                updates.isActive ?? null,
                refreshedIcs,
                sellerProductId,
            ],
            client
        );
        return updated;
    });
};

export const confirmInventoryFreshness = async (userId, sellerProductId) => {
    const seller = await getSellerByUserId(userId);
    const refreshedIcs = Math.round(Number(seller.seller_confidence));

    return withAuditTransaction(userId, async (client) => {
        const [existing] = await query(
            `SELECT seller_product_id FROM seller_products
             WHERE seller_product_id = $1 AND seller_id = $2
             FOR UPDATE`,
            [sellerProductId, seller.seller_id],
            client
        );
        if (!existing) {
            throw new AppError("Inventory item not found in your store", 404);
        }

        const [confirmed] = await query(
            `UPDATE seller_products
             SET inventory_confidence_score = $1,
                 last_verified_at = CURRENT_TIMESTAMP
             WHERE seller_product_id = $2
             RETURNING *`,
            [refreshedIcs, sellerProductId],
            client
        );
        return confirmed;
    });
};

export const getInventoryAuditHistory = async (userId, sellerProductId) => {
    const seller = await getSellerByUserId(userId);

    const [listing] = await query(
        `SELECT seller_product_id FROM seller_products
         WHERE seller_product_id = $1 AND seller_id = $2`,
        [sellerProductId, seller.seller_id]
    );
    if (!listing) {
        throw new AppError("Inventory item not found in your store", 404);
    }

    return query(
        `SELECT h.history_id, h.seller_product_id, h.changed_by_user_id,
                u.first_name, u.last_name, h.changes, h.recorded_at
         FROM seller_product_history h
         LEFT JOIN users u ON u.user_id = h.changed_by_user_id
         WHERE h.seller_product_id = $1
         ORDER BY h.recorded_at DESC
         LIMIT 50`,
        [sellerProductId]
    );
};