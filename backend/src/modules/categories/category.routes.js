import { Router } from "express";
import authenticate from "../../shared/middlewares/authenticate.middleware.js";
import authorize from "../../shared/middlewares/authorize.middleware.js";
import { PERMISSIONS } from "../../shared/authorization/permissions.js";
import {
    getAllCategories,
    addCategory,
    editCategory,
    removeCategory,
} from "./category.controller.js";

const categoryRouter = Router();

categoryRouter.get("/", getAllCategories);
categoryRouter.post("/", authenticate, authorize(PERMISSIONS.CATEGORY_CREATE), addCategory);
categoryRouter.patch(
    "/:categoryId",
    authenticate,
    authorize(PERMISSIONS.CATEGORY_UPDATE),
    editCategory
);
categoryRouter.delete(
    "/:categoryId",
    authenticate,
    authorize(PERMISSIONS.CATEGORY_DELETE),
    removeCategory
);

export default categoryRouter;