import { Router } from "express";
import authenticate from "../../shared/middlewares/authenticate.middleware.js";
import authorize from "../../shared/middlewares/authorize.middleware.js";
import { PERMISSIONS } from "../../shared/authorization/permissions.js";
import {
    createMyStore,
    getMyStore,
    editMyStore,
    togglePresence,
    getAllStores,
    verifyStore,
} from "./seller.controller.js";

const sellerRouter = Router();

sellerRouter.post("/onboard", authenticate, createMyStore);
sellerRouter.get("/me", authenticate, authorize(PERMISSIONS.SELLER_READ), getMyStore);
sellerRouter.patch("/me", authenticate, authorize(PERMISSIONS.SELLER_UPDATE), editMyStore);
sellerRouter.patch(
    "/me/presence",
    authenticate,
    authorize(PERMISSIONS.PRESENCE_UPDATE),
    togglePresence
);

sellerRouter.get("/", authenticate, authorize(PERMISSIONS.SELLER_DELETE), getAllStores);
sellerRouter.patch(
    "/:sellerId/verify",
    authenticate,
    authorize(PERMISSIONS.SELLER_DELETE),
    verifyStore
);

export default sellerRouter;