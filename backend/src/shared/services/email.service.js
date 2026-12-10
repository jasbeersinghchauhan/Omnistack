import nodemailer from "nodemailer";
import Transport from "nodemailer-brevo-transport";

let cachedTransporter = null;

const getBrevoTransporter = () => {
    if (!process.env.EMAIL_USER || !process.env.BREVO_API_KEY) {
        return null;
    }
    if (!cachedTransporter) {
        cachedTransporter = nodemailer.createTransport(
            new Transport({ apiKey: process.env.BREVO_API_KEY })
        );
    }
    return cachedTransporter;
};

export async function sendVerificationEmail(to, username, verificationUrl) {
    if (!to || !verificationUrl) {
        throw new Error("Invalid email parameters");
    }

    const transporter = getBrevoTransporter();
    if (!transporter) {
        console.log(`\n[DEV EMAIL FALLBACK] Verify account for ${username} (${to}):`);
        console.log(`${verificationUrl}\n`);
        return { messageId: "dev-fallback" };
    }

    try {
        const info = await transporter.sendMail({
            from: `"Omnistock" <${process.env.EMAIL_USER}>`,
            to,
            subject: "Verify your Omnistock Account",
            text: `Hello ${username}, verify your email: ${verificationUrl}`,
            html: `
                <div style="background:#fef2f2; padding:20px 0; font-family:Arial, Helvetica, sans-serif; color:#450a0a;">
                    <table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px; background:#ffffff; border:1px solid #fecaca; border-radius:8px;">
                        <tr>
                        <td style="padding:30px; text-align:center;">
                            <h2 style="margin:0 0 15px; color:#450a0a;">
                            Verify your Omnistock email
                            </h2>

                            <p style="font-size:15px; line-height:1.5; margin:0 0 20px;">
                            Hello <strong>${username}</strong>,<br>
                            Please confirm your email address to get started.
                            </p>

                            <a href="${verificationUrl}"
                            style="display:inline-block; padding:12px 24px; background:#dc2626; color:#ffffff; text-decoration:none; font-weight:bold; border-radius:6px;">
                            Verify Email
                            </a>

                            <hr style="border:none; border-top:1px solid #fee2e2; margin:24px 0;">

                            <p style="font-size:12px; color:#991b1b; margin:0;">
                            This is an automated message. Please do not reply.
                            </p>
                        </td>
                        </tr>
                    </table>
                </div>
            `,
        });

        return info;
    } catch (err) {
        console.error("Error sending email: ", err);
        err.message = `Email delivery failed: ${err.message}`;
        throw err;
    }
}

export async function sendPasswordResetEmail(to, resetUrl) {
    if (!to || !resetUrl) {
        throw new Error("Invalid email parameters");
    }

    const transporter = getBrevoTransporter();
    if (!transporter) {
        console.log(`\n[DEV EMAIL FALLBACK] Password reset for ${to}:`);
        console.log(`${resetUrl}\n`);
        return { messageId: "dev-fallback" };
    }

    try {
        const info = await transporter.sendMail({
            from: `"Omnistock" <${process.env.EMAIL_USER}>`,
            to,
            subject: "Reset your Omnistock Password",
            text: `Click the following link to reset your password: ${resetUrl}`,
            html: `
                <div style="background:#fef2f2; padding:20px 0; font-family:Arial, Helvetica, sans-serif; color:#450a0a;">
                    <table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px; background:#ffffff; border:1px solid #fecaca; border-radius:8px;">
                        <tr>
                        <td style="padding:30px; text-align:center;">
                            <h2 style="margin:0 0 15px; color:#450a0a;">Password Reset Request</h2>
                            <p style="font-size:15px; line-height:1.5; margin:0 0 20px;">
                                We received a request to reset your Omnistock password. Click the button below to choose a new one.
                            </p>
                            <a href="${resetUrl}" style="display:inline-block; padding:12px 24px; background:#dc2626; color:#ffffff; text-decoration:none; font-weight:bold; border-radius:6px;">
                                Reset Password
                            </a>
                        </td>
                        </tr>
                    </table>
                </div>
            `,
        });

        return info;
    } catch (err) {
        console.error("Error sending reset email: ", err);
        throw err;
    }
}