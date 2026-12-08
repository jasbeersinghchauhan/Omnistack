import crypto from "crypto";
import valkey from "../../infrastructure/valkey/valkey.js";

const TTL = {
    EMAIL_VERIFY: 24 * 60 * 60, // 24h
    EMAIL_VERIFY_COOLDOWN: 60, // 60s
    PASSWORD_RESET: 30 * 60, // 30m
    REFRESH_TOKEN: 7 * 24 * 60 * 60, // 7d
};

const hashToken = (rawToken) => crypto.createHash("sha256").update(rawToken).digest("hex");

export const generateOpaqueToken = () => crypto.randomBytes(32).toString("hex");

// Email Verification
export const saveEmailVerifyToken = async (userId, rawToken) => {
    const tokenHash = hashToken(rawToken);
    const userVerifyKey = `auth:user_verify:${userId}`;

    // Invalidate old unused tokens
    const oldHash = await valkey.get(userVerifyKey);
    const pipeline = valkey.pipeline();
    if (oldHash) {
        pipeline.del(`auth:verify:${oldHash}`);
    }
    pipeline.set(`auth:verify:${tokenHash}`, JSON.stringify({ userId }), "EX", TTL.EMAIL_VERIFY);
    pipeline.set(userVerifyKey, tokenHash, "EX", TTL.EMAIL_VERIFY);
    await pipeline.exec();
};

export const consumeEmailVerifyToken = async (rawToken) => {
    const data = await valkey.getdel(`auth:verify:${hashToken(rawToken)}`);
    if (!data) return null;

    const parsed = JSON.parse(data);
    await valkey.del(`auth:user_verify:${parsed.userId}`);
    return parsed;
};

// --- Password Reset (1-1)
export const savePasswordResetToken = async (userId, rawToken) => {
    const tokenHash = hashToken(rawToken);
    const userResetKey = `auth:user_reset:${userId}`;

    // Invalidate unused tokens
    const oldHash = await valkey.get(userResetKey);
    const pipeline = valkey.pipeline();
    if (oldHash) {
        pipeline.del(`auth:reset:${oldHash}`);
    }
    pipeline.set(`auth:reset:${tokenHash}`, JSON.stringify({ userId }), "EX", TTL.PASSWORD_RESET);
    pipeline.set(userResetKey, tokenHash, "EX", TTL.PASSWORD_RESET);
    await pipeline.exec();
};

export const peekPasswordResetToken = async (rawToken) => {
    const data = await valkey.get(`auth:reset:${hashToken(rawToken)}`);
    return data ? JSON.parse(data) : null;
};

export const consumePasswordResetToken = async (rawToken) => {
    const data = await valkey.getdel(`auth:reset:${hashToken(rawToken)}`);
    if (!data) return null;

    const parsed = JSON.parse(data);
    await valkey.del(`auth:user_reset:${parsed.userId}`);
    return parsed;
};

// --- Refresh Tokens
export const saveRefreshToken = async (userId, role, rawToken) => {
    const tokenHash = hashToken(rawToken);
    const sessionSetKey = `auth:user_sessions:${userId}`;

    const pipeline = valkey.pipeline();
    pipeline.set(
        `auth:refresh:${tokenHash}`,
        JSON.stringify({ userId, role }),
        "EX",
        TTL.REFRESH_TOKEN,
    );
    pipeline.sadd(sessionSetKey, tokenHash);
    pipeline.expire(sessionSetKey, TTL.REFRESH_TOKEN);
    await pipeline.exec();
};

export const consumeRefreshToken = async (rawToken) => {
    const tokenHash = hashToken(rawToken);
    const data = await valkey.getdel(`auth:refresh:${tokenHash}`);
    if (!data) return null;

    const parsed = JSON.parse(data);
    await valkey.srem(`auth:user_sessions:${parsed.userId}`, tokenHash);
    return parsed;
};

export const revokeRefreshToken = async (rawToken) => {
    await consumeRefreshToken(rawToken);
};

export const revokeAllUserSessions = async (userId) => {
    const sessionSetKey = `auth:user_sessions:${userId}`;
    const hashes = await valkey.smembers(sessionSetKey);

    const pipeline = valkey.pipeline();
    for (const hash of hashes) {
        pipeline.del(`auth:refresh:${hash}`);
    }
    pipeline.del(sessionSetKey);
    await pipeline.exec();
};

// false- Still on cooldown
export const acquireVerifyResendCooldown = async (userId) => {
    const key = `auth:verify_cooldown:${userId}`;
    const result = await valkey.set(key, "1", "EX", TTL.EMAIL_VERIFY_COOLDOWN, "NX");
    return result === "OK";
};
