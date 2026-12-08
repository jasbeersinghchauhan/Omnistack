import { Router } from "express";

import authRateLimiter from "../../shared/middlewares/rateLimiter.middleware.js";
import {
    register,
    login,
    refresh,
    logout,
    forgotPassword,
    resetPassword,
    validateResetToken,
    verifyUserEmail,
    resendVerification,
} from "./auth.controller.js";

const authRouter = Router();

authRouter.post("/register", authRateLimiter, register);
authRouter.post("/login", authRateLimiter, login);
authRouter.post("/refresh", authRateLimiter, refresh);
authRouter.post("/logout", logout);

authRouter.post("/forgot-password", authRateLimiter, forgotPassword);
authRouter.post("/reset-password", authRateLimiter, resetPassword);
authRouter.post("/validate-reset-token", authRateLimiter, validateResetToken);

authRouter.get("/verify-email", authRateLimiter, verifyUserEmail);
authRouter.post("/verify-email", authRateLimiter, verifyUserEmail);
authRouter.post("/resend-verification", authRateLimiter, resendVerification);

export default authRouter;
