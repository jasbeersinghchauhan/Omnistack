import { Router } from "express";
import authenticate from "../../shared/middlewares/authenticate.middleware.js";
import authorize from "../../shared/middlewares/authorize.middleware.js";
import { PERMISSIONS } from "../../shared/authorization/permissions.js";
import {
    getCatalogProducts,
    getCatalogProduct,
    addCatalogProduct,
    editCatalogProduct,
    removeCatalogProduct,
} from "./product.controller.js";

const productRouter = Router();

productRouter.get("/", getCatalogProducts);
productRouter.get("/:productId", getCatalogProduct);
productRouter.post("/", authenticate, authorize(PERMISSIONS.PRODUCT_CREATE), addCatalogProduct);
productRouter.patch(
    "/:productId",
    authenticate,
    authorize(PERMISSIONS.PRODUCT_UPDATE),
    editCatalogProduct
);
productRouter.delete(
    "/:productId",
    authenticate,
    authorize(PERMISSIONS.PRODUCT_DELETE),
    removeCatalogProduct
);

export default productRouter;