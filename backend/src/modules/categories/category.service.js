import { query } from "../../config/db.js";
import { AppError } from "../../utils/appError.js";

export const listCategories = async () => {
    return query(
        `SELECT category_id, category_name, decay_half_life_hours, created_at, updated_at
         FROM category
         ORDER BY category_name ASC`
    );
};

export const createCategory = async ({ categoryName, decayHalfLifeHours }) => {
    const duplicate = await query(
        `SELECT category_id FROM category WHERE LOWER(category_name) = LOWER($1)`,
        [categoryName]
    );
    if (duplicate.length > 0) {
        throw new AppError("A category with this name already exists", 409);
    }

    const [created] = await query(
        `INSERT INTO category (category_name, decay_half_life_hours)
         VALUES ($1, $2)
         RETURNING category_id, category_name, decay_half_life_hours, created_at, updated_at`,
        [categoryName, decayHalfLifeHours]
    );
    return created;
};

export const updateCategory = async (categoryId, { categoryName, decayHalfLifeHours }) => {
    const [existing] = await query(`SELECT category_id FROM category WHERE category_id = $1`, [
        categoryId,
    ]);
    if (!existing) {
        throw new AppError("Category not found", 404);
    }

    const [updated] = await query(
        `UPDATE category
         SET category_name = COALESCE($1, category_name),
             decay_half_life_hours = COALESCE($2, decay_half_life_hours)
         WHERE category_id = $3
         RETURNING category_id, category_name, decay_half_life_hours, created_at, updated_at`,
        [categoryName ?? null, decayHalfLifeHours ?? null, categoryId]
    );
    return updated;
};

export const deleteCategory = async (categoryId) => {
    try {
        const deleted = await query(
            `DELETE FROM category WHERE category_id = $1 RETURNING category_id`,
            [categoryId]
        );
        if (deleted.length === 0) {
            throw new AppError("Category not found", 404);
        }
    } catch (err) {
        if (err.code === "23503") {
            throw new AppError("Cannot delete category because products are assigned to it", 409);
        }
        throw err;
    }
};