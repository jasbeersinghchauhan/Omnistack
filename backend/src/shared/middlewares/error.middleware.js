import { AppError } from "../../utils/appError.js";

export const globalErrorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    if (err instanceof AppError || err.isOperational) {
        const statusCode = err.statusCode || 500;

        return res.status(statusCode).json({
            success: false,
            status: statusCode,
            message: err.message,
            ...(err.details && { details: err.details }),
        });
    }

    console.error("Unhandled Error:", err);

    const isProd = process.env.NODE_ENV === "production";
    return res.status(500).json({
        success: false,
        status: 500,
        message: isProd ? "Internal server error" : err.message || "Internal server error",
        ...(!isProd && { stack: err.stack }),
    });
};

export default globalErrorHandler;
