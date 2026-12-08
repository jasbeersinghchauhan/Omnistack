import express from "express";
import bodyParser from "body-parser";
import passport from "passport";

import "./config/passport.js";

import logger from "./shared/middlewares/logger.middleware.js";
import healthRoutes from "./modules/health/health.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";
import productsRoutes from "./modules/products/product.routes.js";
import globalErrorHandler from "./shared/middlewares/error.middleware.js";

const app = express();

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use(passport.initialize());
app.use(logger);

app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/products", productsRoutes);

app.use((req, res) => {
    return res.status(404).json({
        message: "Route not found",
    });
});

app.use(globalErrorHandler);

export default app;
