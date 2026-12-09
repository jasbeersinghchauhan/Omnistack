import { validateUuid } from "../categories/category.validator.js";
import { validateCreateProduct, validateUpdateProduct } from "./product.validator.js";
import {
    listProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct,
} from "./product.service.js";

export const getCatalogProducts = async (req, res) => {
    const search = req.query.q?.toString() || "";
    const categoryId = req.query.categoryId
        ? validateUuid(req.query.categoryId.toString(), "categoryId")
        : null;

    const products = await listProducts({ search, categoryId });
    return res.status(200).json({ products });
};

export const getCatalogProduct = async (req, res) => {
    const productId = validateUuid(req.params.productId, "productId");
    const product = await getProductById(productId);
    return res.status(200).json({ product });
};

export const addCatalogProduct = async (req, res) => {
    const payload = validateCreateProduct(req.body);
    const product = await createProduct(payload);
    return res.status(201).json({ message: "Product added to centralized catalog", product });
};

export const editCatalogProduct = async (req, res) => {
    const productId = validateUuid(req.params.productId, "productId");
    const payload = validateUpdateProduct(req.body);
    const product = await updateProduct(productId, payload);
    return res.status(200).json({ message: "Catalog product updated", product });
};

export const removeCatalogProduct = async (req, res) => {
    const productId = validateUuid(req.params.productId, "productId");
    await deleteProduct(productId);
    return res.status(200).json({ message: "Catalog product deleted" });
};