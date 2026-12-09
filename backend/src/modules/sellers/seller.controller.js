import { validateUuid } from "../categories/category.validator.js";
import { validateOnboardSeller, validateUpdateSeller } from "./seller.validator.js";
import {
    onboardSellerStore,
    getSellerByUserId,
    updateMyStore,
    updateStorePresence,
    listAllSellers,
    setSellerVerifiedStatus,
} from "./seller.service.js";

export const createMyStore = async (req, res) => {
    const payload = validateOnboardSeller(req.body);
    const seller = await onboardSellerStore(req.user.user_id, payload);
    return res.status(201).json({
        message: "Store registered successfully with initial 75% confidence score",
        seller,
    });
};

export const getMyStore = async (req, res) => {
    const seller = await getSellerByUserId(req.user.user_id);
    return res.status(200).json({ seller });
};

export const editMyStore = async (req, res) => {
    const payload = validateUpdateSeller(req.body);
    const seller = await updateMyStore(req.user.user_id, payload);
    return res.status(200).json({ message: "Store profile updated", seller });
};

export const togglePresence = async (req, res) => {
    const presence = await updateStorePresence(req.user.user_id, req.body?.isOpen);
    return res.status(200).json({ message: "Store availability status updated", presence });
};

export const getAllStores = async (_req, res) => {
    const sellers = await listAllSellers();
    return res.status(200).json({ sellers });
};

export const verifyStore = async (req, res) => {
    const sellerId = validateUuid(req.params.sellerId, "sellerId");
    const seller = await setSellerVerifiedStatus(sellerId, req.body?.verified);
    return res.status(200).json({ message: "Store verification updated", seller });
};