import { query } from "../../config/db.js";
import { AppError } from "../../utils/appError.js";

export const listProducts = async ({ search = "", categoryId = null } = {}) => {
    const conditions = [];
    const params = [];

    if (search.trim()) {
        params.push(`%${search.trim()}%`);
        conditions.push(
            `(p.product_name ILIKE $${params.length} OR p.brand ILIKE $${params.length} OR p.description ILIKE $${params.length})`
        );
    }

    if (categoryId) {
        params.push(categoryId);
        conditions.push(`p.category_id = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    return query(
        `SELECT p.product_id, p.category_id, c.category_name, c.decay_half_life_hours,
                p.product_name, p.brand, p.description, p.image_link, p.created_at, p.updated_at
         FROM product p
         JOIN category c ON c.category_id = p.category_id
         ${whereClause}
         ORDER BY p.product_name ASC`,
        params
    );
};

export const getProductById = async (productId) => {
    const [product] = await query(
        `SELECT p.product_id, p.category_id, c.category_name, c.decay_half_life_hours,
                p.product_name, p.brand, p.description, p.image_link, p.created_at, p.updated_at
         FROM product p
         JOIN category c ON c.category_id = p.category_id
         WHERE p.product_id = $1`,
        [productId]
    );
    if (!product) {
        throw new AppError("Product not found in centralized catalog", 404);
    }
    return product;
};

export const createProduct = async ({ categoryId, productName, brand, description, imageLink }) => {
    const [category] = await query(`SELECT category_id FROM category WHERE category_id = $1`, [
        categoryId,
    ]);
    if (!category) {
        throw new AppError("Assigned category does not exist", 404);
    }

    const [created] = await query(
        `INSERT INTO product (category_id, product_name, brand, description, image_link)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING product_id, category_id, product_name, brand, description, image_link, created_at, updated_at`,
        [categoryId, productName, brand, description, imageLink]
    );
    return created;
};

export const updateProduct = async (productId, updates) => {
    await getProductById(productId);

    if (updates.categoryId) {
        const [category] = await query(`SELECT category_id FROM category WHERE category_id = $1`, [
            updates.categoryId,
        ]);
        if (!category) {
            throw new AppError("Assigned category does not exist", 404);
        }
    }

    const [updated] = await query(
        `UPDATE product
         SET category_id = COALESCE($1, category_id),
             product_name = COALESCE($2, product_name),
             brand = COALESCE($3, brand),
             description = COALESCE($4, description),
             image_link = COALESCE($5, image_link)
         WHERE product_id = $6
         RETURNING product_id, category_id, product_name, brand, description, image_link, created_at, updated_at`,
        [
            updates.categoryId ?? null,
            updates.productName ?? null,
            updates.brand ?? null,
            updates.description ?? null,
            updates.imageLink ?? null,
            productId,
        ]
    );
    return updated;
};

export const deleteProduct = async (productId) => {
    try {
        const deleted = await query(
            `DELETE FROM product WHERE product_id = $1 RETURNING product_id`,
            [productId]
        );
        if (deleted.length === 0) {
            throw new AppError("Product not found", 404);
        }
    } catch (err) {
        if (err.code === "23503") {
            throw new AppError("Cannot delete product because sellers currently list it", 409);
        }
        throw err;
    }
};