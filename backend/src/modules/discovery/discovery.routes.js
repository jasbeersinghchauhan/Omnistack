import { Router } from "express";
import authenticate from "../../shared/middlewares/authenticate.middleware.js";
import authorize from "../../shared/middlewares/authorize.middleware.js";
import { PERMISSIONS } from "../../shared/authorization/permissions.js";
import {
    discoverProducts,
    getStoreDetails,
    triggerIcsRecalculation,
} from "./discovery.controller.js";

const discoveryRouter = Router();

discoveryRouter.get("/search", discoverProducts);
discoveryRouter.get("/stores/:sellerId", getStoreDetails);
discoveryRouter.post(
    "/recalculate-ics",
    authenticate,
    authorize(PERMISSIONS.PRODUCT_CREATE),
    triggerIcsRecalculation
);

export default discoveryRouter;