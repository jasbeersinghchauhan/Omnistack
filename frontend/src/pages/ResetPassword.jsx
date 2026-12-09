import { useActionState, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Loader2, AlertCircle } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { authApi, getErrorMessage } from "../api/auth.api";

export default function ResetPassword() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get("token");

    const [asyncTokenState, setAsyncTokenState] = useState({ status: "checking", error: "" });

    useEffect(() => {
        if (!token) return;

        authApi
            .validateResetToken(token)
            .then(() => setAsyncTokenState({ status: "valid", error: "" }))
            .catch((err) =>
                setAsyncTokenState({ status: "invalid", error: getErrorMessage(err) })
            );
    }, [token]);

    const [state, submitAction, isPending] = useActionState(
        async (_prev, formData) => {
            const newPassword = formData.get("newPassword")?.toString();
            try {
                await authApi.resetPassword(token, newPassword);
                navigate("/login", { replace: true });
                return { error: "" };
            } catch (err) {
                return { error: getErrorMessage(err) };
            }
        },
        { error: "" }
    );

    const tokenState = !token
        ? { status: "invalid", error: "Missing reset token." }
        : asyncTokenState;

    if (tokenState.status === "checking") {
        return (
            <AuthLayout title="Validating link">
                <div className="flex justify-center py-4">
                    <Loader2 className="size-6 animate-spin text-red-600" />
                </div>
            </AuthLayout>
        );
    }

    if (tokenState.status === "invalid") {
        return (
            <AuthLayout title="Invalid Reset Link">
                <p className="mb-6 text-center text-sm font-medium text-red-700">
                    {tokenState.error}
                </p>
                <Link
                    to="/forgot-password"
                    className="block w-full rounded-lg bg-red-600 px-4 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-red-700"
                >
                    Request a new link
                </Link>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="Set new password" subtitle="Choose a strong password for your account">
            {state.error && (
                <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-700 bg-red-600 px-3.5 py-2.5 text-sm text-white">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{state.error}</span>
                </div>
            )}
            <form action={submitAction} className="space-y-4">
                <input
                    name="newPassword"
                    type="password"
                    required
                    placeholder="New password (8–32 chars, upper, lower, digit, symbol)"
                    className="w-full rounded-lg border border-red-200 bg-white px-3.5 py-2.5 text-sm text-red-950 placeholder-red-300 outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
                <button
                    type="submit"
                    disabled={isPending}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                >
                    {isPending && <Loader2 className="size-4 animate-spin" />}
                    {isPending ? "Updating..." : "Reset password"}
                </button>
            </form>
            <p className="mt-6 text-center text-sm text-red-700">
                <Link to="/login" className="font-semibold text-red-600 hover:text-red-800">
                    Back to sign in
                </Link>
            </p>
        </AuthLayout>
    );
}