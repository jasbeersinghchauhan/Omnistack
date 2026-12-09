import { validateUuid } from "../categories/category.validator.js";
import { validateDiscoverySearch } from "./discovery.validator.js";
import { searchNearbyInventory, getPublicStoreProfile } from "./discovery.service.js";
import { enqueueImmediateIcsSync } from "../../infrastructure/queue/ics.queue.js";

export const discoverProducts = async (req, res) => {
    const params = validateDiscoverySearch(req.query);
    const data = await searchNearbyInventory(params);
    return res.status(200).json(data);
};

export const getStoreDetails = async (req, res) => {
    const sellerId = validateUuid(req.params.sellerId, "sellerId");
    const lat = req.query.lat !== undefined ? Number(req.query.lat) : null;
    const lng = req.query.lng !== undefined ? Number(req.query.lng) : null;

    const data = await getPublicStoreProfile(sellerId, {
        lat: Number.isFinite(lat) ? lat : null,
        lng: Number.isFinite(lng) ? lng : null,
    });
    return res.status(200).json(data);
};

export const triggerIcsRecalculation = async (_req, res) => {
    const job = await enqueueImmediateIcsSync();
    return res.status(202).json({
        message: "Inventory Confidence Score recalculation enqueued",
        jobId: job.id,
    });
};