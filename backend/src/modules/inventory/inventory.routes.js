import { Router } from "express";
import authenticate from "../../shared/middlewares/authenticate.middleware.js";
import authorize from "../../shared/middlewares/authorize.middleware.js";
import { PERMISSIONS } from "../../shared/authorization/permissions.js";
import {
    getMyInventory,
    createInventoryItem,
    patchInventoryItem,
    verifyStockStillAccurate,
    getItemAuditHistory,
} from "./inventory.controller.js";

const inventoryRouter = Router();

inventoryRouter.get("/me", authenticate, authorize(PERMISSIONS.SELLER_PRODUCT_READ), getMyInventory);
inventoryRouter.post(
    "/",
    authenticate,
    authorize(PERMISSIONS.SELLER_PRODUCT_CREATE),
    createInventoryItem
);
inventoryRouter.patch(
    "/:sellerProductId",
    authenticate,
    authorize(PERMISSIONS.SELLER_PRODUCT_UPDATE),
    patchInventoryItem
);
inventoryRouter.post(
    "/:sellerProductId/confirm",
    authenticate,
    authorize(PERMISSIONS.SELLER_PRODUCT_UPDATE),
    verifyStockStillAccurate
);
inventoryRouter.get(
    "/:sellerProductId/history",
    authenticate,
    authorize(PERMISSIONS.SELLER_PRODUCT_READ),
    getItemAuditHistory
);

export default inventoryRouter;