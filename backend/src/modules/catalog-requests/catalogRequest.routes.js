import { Router } from "express";
import authenticate from "../../shared/middlewares/authenticate.middleware.js";
import authorize from "../../shared/middlewares/authorize.middleware.js";
import { PERMISSIONS } from "../../shared/authorization/permissions.js";
import {
    createRequest,
    getMyRequests,
    getAllRequests,
    reviewRequest,
} from "./catalogRequest.controller.js";

const catalogRequestRouter = Router();

catalogRequestRouter.post(
    "/",
    authenticate,
    authorize(PERMISSIONS.CATALOG_REQUEST_CREATE),
    createRequest
);
catalogRequestRouter.get(
    "/mine",
    authenticate,
    authorize(PERMISSIONS.CATALOG_REQUEST_READ),
    getMyRequests
);
catalogRequestRouter.get(
    "/",
    authenticate,
    authorize(PERMISSIONS.CATALOG_REQUEST_REVIEW),
    getAllRequests
);
catalogRequestRouter.patch(
    "/:requestId/review",
    authenticate,
    authorize(PERMISSIONS.CATALOG_REQUEST_REVIEW),
    reviewRequest
);

export default catalogRequestRouter;