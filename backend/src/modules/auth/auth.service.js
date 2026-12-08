import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool, query } from "../../config/db.js";
import { AppError } from "../../utils/appError.js";
import {
    sendVerificationEmail,
    sendPasswordResetEmail,
} from "../../shared/services/email.service.js";
import {
    generateOpaqueToken,
    saveEmailVerifyToken,
    consumeEmailVerifyToken,
    savePasswordResetToken,
    peekPasswordResetToken,
    consumePasswordResetToken,
    saveRefreshToken,
    consumeRefreshToken,
    revokeRefreshToken,
    revokeAllUserSessions,
    acquireVerifyResendCooldown,
} from "./token.store.js";

const BCRYPT_ROUNDS = 12;
const ACCESS_TOKEN_TTL = "15m";

const signAccessToken = (user) =>
    jwt.sign({ userId: user.user_id, role: user.role }, process.env.JWT_SECRET, {
        expiresIn: ACCESS_TOKEN_TTL,
    });

export const doesUserExist = async (email) => {
    if (!email) throw new AppError("Email field missing", 400);
    const rows = await query(`SELECT user_id FROM users WHERE email = $1`, [email]);
    return rows.length > 0;
};

export const registerLocalUser = async ({ firstName, lastName, email, phoneNumber, password }) => {
    const client = await pool.connect();
    let user;
    let rawToken;

    try {
        await client.query("BEGIN");

        const existing = await query(
            `SELECT user_id FROM users WHERE email = $1 OR ($2::text IS NOT NULL AND phone = $2)`,
            [email, phoneNumber],
            client,
        );
        if (existing.length > 0) {
            throw new AppError("An account with this email or phone already exists", 409);
        }

        const rows = await query(
            `INSERT INTO users (first_name, last_name, email, phone, role)
             VALUES ($1, $2, $3, $4, 'customer')
             RETURNING user_id, first_name, last_name, email, role`,
            [firstName, lastName, email, phoneNumber],
            client,
        );

        user = rows[0];

        const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

        await query(
            `INSERT INTO user_auth_providers (user_id, provider, password_hash)
             VALUES ($1, 'local', $2)`,
            [user.user_id, passwordHash],
            client,
        );

        // Write to valkey
        rawToken = generateOpaqueToken();
        await saveEmailVerifyToken(user.user_id, rawToken);

        await client.query("COMMIT");
    } catch (err) {
        await client.query("ROLLBACK");
        if (err instanceof AppError) throw err;
        if (err.code === "23505") {
            throw new AppError("Email or phone already exists", 409);
        }
        throw err;
    } finally {
        client.release();
    }

    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${rawToken}`;
    await sendVerificationEmail(user.email, user.first_name, verificationUrl);

    return user;
};

export const verifyEmailToken = async (rawToken) => {
    if (!rawToken) throw new AppError("Verification token is required", 400);

    const payload = await consumeEmailVerifyToken(rawToken);
    if (!payload) {
        throw new AppError("Invalid or expired verification token", 400);
    }

    await query(`UPDATE users SET is_email_verified = TRUE WHERE user_id = $1`, [payload.userId]);
    return true;
};

export const loginUser = async (email, password) => {
    const [user] = await query(
        `SELECT u.user_id, u.first_name, u.last_name, u.email, u.role,
                u.is_active, u.is_email_verified, p.password_hash
         FROM users u
         JOIN user_auth_providers p
           ON p.user_id = u.user_id AND p.provider = 'local'
         WHERE u.email = $1`,
        [email],
    );

    if (!user) {
        throw new AppError("Invalid email or password", 401);
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
        throw new AppError("Invalid email or password", 401);
    }

    if (!user.is_active) {
        throw new AppError("Account is deactivated. Contact support.", 403);
    }

    if (!user.is_email_verified) {
        throw new AppError("Please verify your email before logging in", 403);
    }

    const accessToken = signAccessToken(user);
    const refreshToken = generateOpaqueToken();
    await saveRefreshToken(user.user_id, user.role, refreshToken);

    return {
        accessToken,
        refreshToken,
        user: {
            userId: user.user_id,
            firstName: user.first_name,
            lastName: user.last_name,
            email: user.email,
            role: user.role,
        },
    };
};

export const refreshAccessToken = async (rawRefreshToken) => {
    if (!rawRefreshToken) throw new AppError("Refresh token is required", 400);

    const session = await consumeRefreshToken(rawRefreshToken);
    if (!session) {
        throw new AppError("Invalid or expired refresh token", 401);
    }

    const [user] = await query(`SELECT user_id, role, is_active FROM users WHERE user_id = $1`, [
        session.userId,
    ]);

    if (!user || !user.is_active) {
        throw new AppError("Account is inactive or no longer exists", 401);
    }

    const accessToken = signAccessToken(user);
    const newRefreshToken = generateOpaqueToken();
    await saveRefreshToken(user.user_id, user.role, newRefreshToken);

    return { accessToken, refreshToken: newRefreshToken };
};

export const logoutUser = async (rawRefreshToken) => {
    if (!rawRefreshToken) return;
    await revokeRefreshToken(rawRefreshToken);
};

export const generatePasswordResetToken = async (email) => {
    const [user] = await query(
        `SELECT u.user_id, u.email
         FROM users u
         JOIN user_auth_providers p ON p.user_id = u.user_id AND p.provider = 'local'
         WHERE u.email = $1 AND u.is_active = TRUE`,
        [email],
    );

    if (!user) return;

    const rawToken = generateOpaqueToken();
    await savePasswordResetToken(user.user_id, rawToken);

    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${rawToken}`;
    await sendPasswordResetEmail(user.email, resetUrl);
};

export const checkResetTokenIsValid = async (rawToken) => {
    const payload = await peekPasswordResetToken(rawToken);
    if (!payload) {
        throw new AppError("Invalid or expired reset token", 400);
    }
    return true;
};

export const resetUserPassword = async (rawToken, newPassword) => {
    const payload = await consumePasswordResetToken(rawToken);
    if (!payload) {
        throw new AppError("Invalid or expired reset token", 400);
    }

    const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

    await query(
        `UPDATE user_auth_providers
         SET password_hash = $1
         WHERE user_id = $2 AND provider = 'local'`,
        [newHash, payload.userId],
    );

    await revokeAllUserSessions(payload.userId);
};

export const resendVerificationEmail = async (email) => {
    const [user] = await query(
        `SELECT user_id, first_name, email, is_email_verified, is_active
         FROM users
         WHERE email = $1`,
        [email],
    );

    if (!user || !user.is_active || user.is_email_verified) {
        return;
    }

    const canResend = await acquireVerifyResendCooldown(user.user_id);
    if (!canResend) {
        throw new AppError(
            "Verification email recently sent. Please wait 60 seconds before trying again.",
            429,
        );
    }

    const rawToken = generateOpaqueToken();
    await saveEmailVerifyToken(user.user_id, rawToken);

    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${rawToken}`;
    await sendVerificationEmail(user.email, user.first_name, verificationUrl);
};
