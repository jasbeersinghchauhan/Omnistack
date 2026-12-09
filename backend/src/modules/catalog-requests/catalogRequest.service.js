import { pool, query } from "../../config/db.js";
import { AppError } from "../../utils/appError.js";
import { getSellerByUserId } from "../sellers/seller.service.js";

export const submitCatalogRequest = async (userId, payload) => {
    const seller = await getSellerByUserId(userId);

    if (payload.requestType === "product") {
        const [category] = await query(`SELECT category_id FROM category WHERE category_id = $1`, [
            payload.categoryId,
        ]);
        if (!category) {
            throw new AppError("Selected category does not exist", 404);
        }
    }

    const [request] = await query(
        `INSERT INTO catalog_requests (
            seller_id, request_type, proposed_category_name, category_id,
            product_name, brand, description, image_link
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
            seller.seller_id,
            payload.requestType,
            payload.proposedCategoryName ?? null,
            payload.categoryId ?? null,
            payload.productName ?? null,
            payload.brand ?? null,
            payload.description ?? null,
            payload.imageLink ?? null,
        ]
    );
    return request;
};

export const listSellerRequests = async (userId) => {
    const seller = await getSellerByUserId(userId);
    return query(
        `SELECT cr.*, c.category_name
         FROM catalog_requests cr
         LEFT JOIN category c ON c.category_id = cr.category_id
         WHERE cr.seller_id = $1
         ORDER BY cr.created_at DESC`,
        [seller.seller_id]
    );
};

export const listAllCatalogRequests = async (statusFilter = null) => {
    const params = [];
    let where = "";
    if (statusFilter && ["pending", "approved", "rejected"].includes(statusFilter)) {
        params.push(statusFilter);
        where = "WHERE cr.status = $1";
    }

    return query(
        `SELECT cr.*, s.store_name, c.category_name
         FROM catalog_requests cr
         JOIN seller s ON s.seller_id = cr.seller_id
         LEFT JOIN category c ON c.category_id = cr.category_id
         ${where}
         ORDER BY
            CASE WHEN cr.status = 'pending' THEN 0 ELSE 1 END,
            cr.created_at DESC`,
        params
    );
};

export const reviewCatalogRequest = async (
    requestId,
    adminUserId,
    { status, adminNotes, decayHalfLifeHours }
) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const [request] = await query(
            `SELECT * FROM catalog_requests WHERE request_id = $1 FOR UPDATE`,
            [requestId],
            client
        );

        if (!request) {
            throw new AppError("Catalog request not found", 404);
        }
        if (request.status !== "pending") {
            throw new AppError(`Request has already been ${request.status}`, 409);
        }

        let createdCatalogItem = null;

        if (status === "approved") {
            if (request.request_type === "category") {
                const existing = await query(
                    `SELECT category_id FROM category WHERE LOWER(category_name) = LOWER($1)`,
                    [request.proposed_category_name],
                    client
                );
                if (existing.length > 0) {
                    throw new AppError("Category already exists in centralized catalog", 409);
                }

                const [cat] = await query(
                    `INSERT INTO category (category_name, decay_half_life_hours)
                     VALUES ($1, $2)
                     RETURNING category_id, category_name, decay_half_life_hours`,
                    [request.proposed_category_name, decayHalfLifeHours],
                    client
                );
                createdCatalogItem = cat;
            } else {
                const [prod] = await query(
                    `INSERT INTO product (category_id, product_name, brand, description, image_link)
                     VALUES ($1, $2, $3, $4, $5)
                     RETURNING product_id, category_id, product_name, brand, description, image_link`,
                    [
                        request.category_id,
                        request.product_name,
                        request.brand,
                        request.description,
                        request.image_link,
                    ],
                    client
                );
                createdCatalogItem = prod;
            }
        }

        const [updatedRequest] = await query(
            `UPDATE catalog_requests
             SET status = $1,
                 admin_notes = $2,
                 reviewed_by = $3
             WHERE request_id = $4
             RETURNING *`,
            [status, adminNotes, adminUserId, requestId],
            client
        );

        await client.query("COMMIT");
        return { request: updatedRequest, createdCatalogItem };
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
};