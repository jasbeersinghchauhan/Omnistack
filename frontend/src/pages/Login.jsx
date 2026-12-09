import { useActionState, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { Loader2, Mail, Lock, AlertCircle, CheckCircle2 } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { authApi, getErrorMessage } from "../api/auth.api";

export default function Login() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const [resendMsg, setResendMsg] = useState("");

    const verifiedBanner = searchParams.get("verified") === "true";

    const [state, submitAction, isPending] = useActionState(
        async (_prev, formData) => {
            const email = formData.get("email")?.toString().trim();
            const password = formData.get("password")?.toString();
            setResendMsg("");

            try {
                const loggedInUser = await login(email, password);
                const defaultPath =
                    loggedInUser.role === "admin"
                        ? "/admin"
                        : loggedInUser.role === "seller"
                            ? "/seller"
                            : "/discover";
                navigate(location.state?.from?.pathname || defaultPath, { replace: true });
                return { error: "", needsVerification: false, email };
            } catch (err) {
                const msg = getErrorMessage(err);
                const needsVerification =
                    err?.response?.status === 403 && msg.toLowerCase().includes("verify");
                return { error: msg, needsVerification, email };
            }
        },
        { error: "", needsVerification: false, email: "" }
    );

    const handleResend = async () => {
        try {
            const res = await authApi.resendVerification(state.email);
            setResendMsg(res.message);
        } catch (err) {
            setResendMsg(getErrorMessage(err));
        }
    };

    return (
        <AuthLayout title="Sign in to OmniStock" subtitle="Hyperlocal inventory discovery">
            {verifiedBanner && (
                <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900">
                    <CheckCircle2 className="size-4 shrink-0 text-red-600" />
                    <span>Email verified! You can now sign in.</span>
                </div>
            )}

            {state.error && (
                <div className="mb-4 rounded-lg border border-red-700 bg-red-600 px-3.5 py-2.5 text-sm text-white">
                    <div className="flex items-center gap-2">
                        <AlertCircle className="size-4 shrink-0 text-white" />
                        <span>{state.error}</span>
                    </div>
                    {state.needsVerification && (
                        <button
                            type="button"
                            onClick={handleResend}
                            className="mt-2 rounded bg-white px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                            Resend verification email
                        </button>
                    )}
                </div>
            )}

            {resendMsg && (
                <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900">
                    {resendMsg}
                </p>
            )}

            <form action={submitAction} className="space-y-4">
                <div>
                    <label className="mb-1.5 block text-sm font-medium text-red-900">Email</label>
                    <div className="relative">
                        <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-red-400" />
                        <input
                            name="email"
                            type="email"
                            required
                            defaultValue={state.email}
                            placeholder="you@example.com"
                            className="w-full rounded-lg border border-red-200 bg-white py-2.5 pr-3 pl-9 text-sm text-red-950 placeholder-red-300 outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                        />
                    </div>
                </div>

                <div>
                    <div className="mb-1.5 flex items-center justify-between">
                        <label className="text-sm font-medium text-red-900">Password</label>
                        <Link
                            to="/forgot-password"
                            className="text-xs font-medium text-red-600 hover:text-red-800"
                        >
                            Forgot password?
                        </Link>
                    </div>
                    <div className="relative">
                        <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-red-400" />
                        <input
                            name="password"
                            type="password"
                            required
                            placeholder="••••••••"
                            className="w-full rounded-lg border border-red-200 bg-white py-2.5 pr-3 pl-9 text-sm text-red-950 placeholder-red-300 outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={isPending}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {isPending && <Loader2 className="size-4 animate-spin" />}
                    {isPending ? "Signing in..." : "Sign in"}
                </button>
            </form>

            <p className="mt-6 text-center text-sm text-red-700">
                New to OmniStock?{" "}
                <Link to="/register" className="font-semibold text-red-600 hover:text-red-800">
                    Create an account
                </Link>
            </p>
        </AuthLayout>
    );
}