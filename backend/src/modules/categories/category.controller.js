import {
    validateUuid,
    validateCreateCategory,
    validateUpdateCategory,
} from "./category.validator.js";
import {
    listCategories,
    createCategory,
    updateCategory,
    deleteCategory,
} from "./category.service.js";

export const getAllCategories = async (_req, res) => {
    const categories = await listCategories();
    return res.status(200).json({ categories });
};

export const addCategory = async (req, res) => {
    const payload = validateCreateCategory(req.body);
    const category = await createCategory(payload);
    return res.status(201).json({ message: "Category created", category });
};

export const editCategory = async (req, res) => {
    const categoryId = validateUuid(req.params.categoryId, "categoryId");
    const payload = validateUpdateCategory(req.body);
    const category = await updateCategory(categoryId, payload);
    return res.status(200).json({ message: "Category updated", category });
};

export const removeCategory = async (req, res) => {
    const categoryId = validateUuid(req.params.categoryId, "categoryId");
    await deleteCategory(categoryId);
    return res.status(200).json({ message: "Category deleted" });
};