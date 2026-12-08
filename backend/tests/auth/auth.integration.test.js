import request from "supertest";
import jwt from "jsonwebtoken";
import { jest } from "@jest/globals";

jest.setTimeout(30000);

// 1. Mock email service BEFORE importing app
const sendVerificationEmailMock = jest.fn().mockResolvedValue({ messageId: "test-verify" });
const sendPasswordResetEmailMock = jest.fn().mockResolvedValue({ messageId: "test-reset" });

await jest.unstable_mockModule("../../src/shared/services/email.service.js", () => ({
    sendVerificationEmail: sendVerificationEmailMock,
    sendPasswordResetEmail: sendPasswordResetEmailMock,
}));

await jest.unstable_mockModule("../../src/modules/products/product.routes.js", () => ({
    default: (req, res, next) => next(),
}));

// 2. Dynamic imports after mocks are registered
const { default: app } = await import("../../src/app.js");
const { pool, query } = await import("../../src/config/db.js");
const { connectValkey, disconnectValkey } =
    await import("../../src/infrastructure/valkey/valkey.js");

const extractTokenFromUrl = (url) => new URL(url).searchParams.get("token");

const createdEmails = [];
const makeUser = (prefix = "auth") => {
    const email = `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}@example.com`;
    createdEmails.push(email);
    return {
        firstName: "Test",
        lastName: "User",
        email,
        password: "SecurePassword123!",
    };
};

beforeAll(async () => {
    await connectValkey();
    await query("SELECT 1");
});

beforeEach(() => {
    sendVerificationEmailMock.mockClear();
    sendPasswordResetEmailMock.mockClear();
});

afterAll(async () => {
    if (createdEmails.length > 0) {
        // ON DELETE CASCADE automatically cleans up user_auth_providers
        await query(`DELETE FROM users WHERE email = ANY($1::text[])`, [createdEmails]);
    }
    await disconnectValkey();
    await pool.end();
});

describe("Authentication System (PG + Valkey)", () => {
    const primaryUser = makeUser("primary");
    let verificationToken;
    let accessToken;
    let refreshToken;

    describe("1. Registration & Email Verification", () => {
        test("registers a new user, hashes password in user_auth_providers, and sends verification email", async () => {
            console.log("1. Sending register request...");
            const res = await request(app)
                .post("/api/v1/auth/register")
                .send({ ...primaryUser, role: "admin" }); // should ignore client role
            console.log("2. Got register response:", res.statusCode);

            expect(res.statusCode).toBe(201);
            expect(sendVerificationEmailMock).toHaveBeenCalledTimes(1);

            const [, , verificationUrl] = sendVerificationEmailMock.mock.calls[0];
            verificationToken = extractTokenFromUrl(verificationUrl);
            expect(verificationToken).toHaveLength(64);

            // Verify DB state directly
            const [dbUser] = await query(
                `SELECT u.role, u.is_email_verified, p.password_hash
                 FROM users u
                 JOIN user_auth_providers p ON p.user_id = u.user_id
                 WHERE u.email = $1 AND p.provider = 'local'`,
                [primaryUser.email],
            );

            expect(dbUser.role).toBe("customer");
            expect(dbUser.is_email_verified).toBe(false);
            expect(dbUser.password_hash).not.toBe(primaryUser.password);
            expect(dbUser.password_hash.startsWith("$2b$")).toBe(true);
        });

        test("rejects duplicate email with 409", async () => {
            const res = await request(app).post("/api/v1/auth/register").send(primaryUser);

            expect(res.statusCode).toBe(409);
        });

        test("rejects invalid email or weak password with 400", async () => {
            const badEmail = await request(app)
                .post("/api/v1/auth/register")
                .send({ ...primaryUser, email: "not-an-email" });
            expect(badEmail.statusCode).toBe(400);

            const weakPass = await request(app)
                .post("/api/v1/auth/register")
                .send({ ...makeUser("weak"), password: "short" });
            expect(weakPass.statusCode).toBe(400);
        });

        test("blocks login before email is verified (403)", async () => {
            const res = await request(app)
                .post("/api/v1/auth/login")
                .send({ email: primaryUser.email, password: primaryUser.password });

            expect(res.statusCode).toBe(403);
        });

        test("enforces 60s cooldown on resend-verification and invalidates old token", async () => {
            const firstResend = await request(app)
                .post("/api/v1/auth/resend-verification")
                .send({ email: primaryUser.email });
            expect(firstResend.statusCode).toBe(200);
            expect(sendVerificationEmailMock).toHaveBeenCalledTimes(1);

            const oldToken = verificationToken;
            const [, , newUrl] = sendVerificationEmailMock.mock.calls[0];
            verificationToken = extractTokenFromUrl(newUrl);

            // Second immediate resend hits Valkey cooldown
            const secondResend = await request(app)
                .post("/api/v1/auth/resend-verification")
                .send({ email: primaryUser.email });
            expect(secondResend.statusCode).toBe(429);

            // Old token should no longer work
            const oldVerify = await request(app)
                .post("/api/v1/auth/verify-email")
                .send({ token: oldToken });
            expect(oldVerify.statusCode).toBe(400);
        });

        test("verifies email with latest token and rejects token reuse", async () => {
            const res = await request(app)
                .post("/api/v1/auth/verify-email")
                .send({ token: verificationToken });

            expect(res.statusCode).toBe(200);

            // Single-use check (GETDEL)
            const replay = await request(app)
                .post("/api/v1/auth/verify-email")
                .send({ token: verificationToken });
            expect(replay.statusCode).toBe(400);
        });
    });

    describe("2. Login, JWT & Refresh Token Rotation", () => {
        test("rejects wrong password with 401", async () => {
            const res = await request(app)
                .post("/api/v1/auth/login")
                .send({ email: primaryUser.email, password: "WrongPassword123" });

            expect(res.statusCode).toBe(401);
        });

        test("logs in verified user and returns valid JWT + refresh token", async () => {
            const res = await request(app)
                .post("/api/v1/auth/login")
                .send({ email: primaryUser.email, password: primaryUser.password });

            expect(res.statusCode).toBe(200);
            expect(res.body.accessToken).toBeDefined();
            expect(res.body.refreshToken).toBeDefined();
            expect(res.body.user).toMatchObject({
                firstName: primaryUser.firstName,
                lastName: primaryUser.lastName,
                email: primaryUser.email,
                role: "customer",
            });
            expect(res.body.user).not.toHaveProperty("password_hash");

            accessToken = res.body.accessToken;
            refreshToken = res.body.refreshToken;

            const payload = jwt.verify(accessToken, process.env.JWT_SECRET);
            expect(payload.userId).toBe(res.body.user.userId);
            expect(payload.role).toBe("customer");
            expect(payload.exp).toBeGreaterThan(payload.iat);
        });

        test("rotates refresh token and invalidates the old one", async () => {
            const res = await request(app).post("/api/v1/auth/refresh").send({ refreshToken });

            expect(res.statusCode).toBe(200);
            expect(res.body.accessToken).toBeDefined();
            expect(res.body.refreshToken).not.toBe(refreshToken);

            // Reusing old refresh token must fail
            const replay = await request(app).post("/api/v1/auth/refresh").send({ refreshToken });
            expect(replay.statusCode).toBe(401);

            refreshToken = res.body.refreshToken;
        });

        test("logs out and revokes the refresh token", async () => {
            const logoutRes = await request(app).post("/api/v1/auth/logout").send({ refreshToken });
            expect(logoutRes.statusCode).toBe(200);

            const afterLogout = await request(app)
                .post("/api/v1/auth/refresh")
                .send({ refreshToken });
            expect(afterLogout.statusCode).toBe(401);
        });
    });

    describe("3. Password Reset & Session Revocation", () => {
        let resetToken;
        let activeRefreshBeforeReset;
        const newPassword = "NewSecurePassword456!";

        test("issues reset token, validates it, resets password, and revokes all active sessions", async () => {
            // Create an active session first
            const loginRes = await request(app)
                .post("/api/v1/auth/login")
                .send({ email: primaryUser.email, password: primaryUser.password });
            activeRefreshBeforeReset = loginRes.body.refreshToken;

            // Request reset
            const forgotRes = await request(app)
                .post("/api/v1/auth/forgot-password")
                .send({ email: primaryUser.email });
            expect(forgotRes.statusCode).toBe(200);
            expect(sendPasswordResetEmailMock).toHaveBeenCalledTimes(1);

            const [, resetUrl] = sendPasswordResetEmailMock.mock.calls[0];
            resetToken = extractTokenFromUrl(resetUrl);

            // Validate reset token (peeks without consuming)
            const validateRes = await request(app)
                .post("/api/v1/auth/validate-reset-token")
                .send({ token: resetToken });
            expect(validateRes.statusCode).toBe(200);

            // Reset password
            const resetRes = await request(app)
                .post("/api/v1/auth/reset-password")
                .send({ token: resetToken, newPassword });
            expect(resetRes.statusCode).toBe(200);

            // Old session must be revoked
            const oldSession = await request(app)
                .post("/api/v1/auth/refresh")
                .send({ refreshToken: activeRefreshBeforeReset });
            expect(oldSession.statusCode).toBe(401);

            // Old password fails, new password succeeds
            const oldLogin = await request(app)
                .post("/api/v1/auth/login")
                .send({ email: primaryUser.email, password: primaryUser.password });
            expect(oldLogin.statusCode).toBe(401);

            const newLogin = await request(app)
                .post("/api/v1/auth/login")
                .send({ email: primaryUser.email, password: newPassword });
            expect(newLogin.statusCode).toBe(200);
        });
    });
});
