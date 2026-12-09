import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import passport from "passport";

import "./config/passport.js";

import logger from "./shared/middlewares/logger.middleware.js";
import healthRoutes from "./modules/health/health.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import categoryRoutes from "./modules/categories/category.routes.js";
import productsRoutes from "./modules/products/product.routes.js";
import catalogRequestRoutes from "./modules/catalog-requests/catalogRequest.routes.js";
import sellerRoutes from "./modules/sellers/seller.routes.js";
import inventoryRoutes from "./modules/inventory/inventory.routes.js";
import discoveryRoutes from "./modules/discovery/discovery.routes.js";
import globalErrorHandler from "./shared/middlewares/error.middleware.js";

const app = express();

app.use(
    cors({
        origin: process.env.FRONTEND_URL || "http://localhost:5173",
        credentials: true,
    })
);

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(passport.initialize());
app.use(logger);

app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/products", productsRoutes);
app.use("/api/v1/catalog-requests", catalogRequestRoutes);
app.use("/api/v1/sellers", sellerRoutes);
app.use("/api/v1/inventory", inventoryRoutes);
app.use("/api/v1/discovery", discoveryRoutes);

app.use((req, res) => {
    return res.status(404).json({
        success: false,
        message: "Route not found",
    });
});

app.use(globalErrorHandler);

export default app;