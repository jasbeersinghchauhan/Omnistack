import {
    registerLocalUser,
    verifyEmailToken,
    loginUser,
    refreshAccessToken,
    logoutUser,
    generatePasswordResetToken,
    checkResetTokenIsValid,
    resetUserPassword,
    resendVerificationEmail,
} from "./auth.service.js";
import {
    validateSignUpFields,
    validateSignInFields,
    validateForgotPasswordFields,
    validateResetPasswordFields,
} from "../../shared/validators/auth.validator.js";
import { AppError } from "../../utils/appError.js";

export const register = async (req, res) => {
    const fields = await validateSignUpFields(req.body);
    await registerLocalUser(fields);

    return res.status(201).json({
        message: "Registration successful. Please check your email to verify your account.",
    });
};

export const verifyUserEmail = async (req, res) => {
    const token = req.query.token || req.body?.token;
    await verifyEmailToken(token);

    if (req.method === "GET") {
        return res.redirect(`${process.env.FRONTEND_URL}/login?verified=true`);
    }

    return res.status(200).json({ message: "Email verified successfully" });
};

export const login = async (req, res) => {
    const { email, password } = await validateSignInFields(req.body);
    const data = await loginUser(email, password);

    return res.status(200).json({
        message: "Login successful",
        ...data,
    });
};

export const refresh = async (req, res) => {
    const { refreshToken } = req.body;
    const tokens = await refreshAccessToken(refreshToken);

    return res.status(200).json(tokens);
};

export const logout = async (req, res) => {
    const { refreshToken } = req.body;
    await logoutUser(refreshToken);

    return res.status(200).json({ message: "Logged out successfully" });
};

export const forgotPassword = async (req, res) => {
    const email = await validateForgotPasswordFields(req.body.email);
    await generatePasswordResetToken(email);

    return res.status(200).json({
        message: "If an account with that email exists, a password reset link has been sent.",
    });
};

export const validateResetToken = async (req, res) => {
    const { token } = req.body;
    if (!token) throw new AppError("Token is required", 400);

    await checkResetTokenIsValid(token);
    return res.status(200).json({ message: "Token is valid" });
};

export const resetPassword = async (req, res) => {
    const { token, newPassword } = await validateResetPasswordFields(
        req.body.token,
        req.body.newPassword,
    );
    await resetUserPassword(token, newPassword);

    return res.status(200).json({ message: "Password reset successfully" });
};

export const resendVerification = async (req, res) => {
    const email = await validateForgotPasswordFields(req.body.email);
    await resendVerificationEmail(email);

    return res.status(200).json({
        message:
            "If an unverified account with that email exists, a new verification link has been sent.",
    });
};
