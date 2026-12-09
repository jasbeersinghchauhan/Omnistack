import { validateUuid } from "../categories/category.validator.js";
import {
    validateCreateCatalogRequest,
    validateReviewCatalogRequest,
} from "./catalogRequest.validator.js";
import {
    submitCatalogRequest,
    listSellerRequests,
    listAllCatalogRequests,
    reviewCatalogRequest,
} from "./catalogRequest.service.js";

export const createRequest = async (req, res) => {
    const payload = validateCreateCatalogRequest(req.body);
    const request = await submitCatalogRequest(req.user.user_id, payload);
    return res.status(201).json({
        message: "Catalog request submitted for admin verification",
        request,
    });
};

export const getMyRequests = async (req, res) => {
    const requests = await listSellerRequests(req.user.user_id);
    return res.status(200).json({ requests });
};

export const getAllRequests = async (req, res) => {
    const status = req.query.status?.toString() || null;
    const requests = await listAllCatalogRequests(status);
    return res.status(200).json({ requests });
};

export const reviewRequest = async (req, res) => {
    const requestId = validateUuid(req.params.requestId, "requestId");
    const payload = validateReviewCatalogRequest(req.body);
    const result = await reviewCatalogRequest(requestId, req.user.user_id, payload);
    return res.status(200).json({
        message: `Catalog request ${payload.status}`,
        ...result,
    });
};