import { validateUuid } from "../categories/category.validator.js";
import { validateAddInventory, validateUpdateInventory } from "./inventory.validator.js";
import {
    listSellerInventory,
    addSellerInventoryItem,
    updateSellerInventoryItem,
    confirmInventoryFreshness,
    getInventoryAuditHistory,
} from "./inventory.service.js";

export const getMyInventory = async (req, res) => {
    const items = await listSellerInventory(req.user.user_id);
    return res.status(200).json({ inventory: items });
};

export const createInventoryItem = async (req, res) => {
    const payload = validateAddInventory(req.body);
    const item = await addSellerInventoryItem(req.user.user_id, payload);
    return res.status(201).json({ message: "Product added to store inventory", item });
};

export const patchInventoryItem = async (req, res) => {
    const sellerProductId = validateUuid(req.params.sellerProductId, "sellerProductId");
    const payload = validateUpdateInventory(req.body);
    const item = await updateSellerInventoryItem(req.user.user_id, sellerProductId, payload);
    return res.status(200).json({ message: "Inventory updated and confidence refreshed", item });
};

export const verifyStockStillAccurate = async (req, res) => {
    const sellerProductId = validateUuid(req.params.sellerProductId, "sellerProductId");
    const item = await confirmInventoryFreshness(req.user.user_id, sellerProductId);
    return res.status(200).json({ message: "Stock freshness confirmed", item });
};

export const getItemAuditHistory = async (req, res) => {
    const sellerProductId = validateUuid(req.params.sellerProductId, "sellerProductId");
    const history = await getInventoryAuditHistory(req.user.user_id, sellerProductId);
    return res.status(200).json({ history });
};