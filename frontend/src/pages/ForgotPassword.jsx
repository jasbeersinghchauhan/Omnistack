import { useActionState } from "react";
import { Link } from "react-router";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { authApi, getErrorMessage } from "../api/auth.api";

export default function ForgotPassword() {
    const [state, submitAction, isPending] = useActionState(
        async (_prev, formData) => {
            const email = formData.get("email")?.toString().trim();
            try {
                const res = await authApi.forgotPassword(email);
                return { error: "", success: res.message };
            } catch (err) {
                return { error: getErrorMessage(err), success: "" };
            }
        },
        { error: "", success: "" }
    );

    return (
        <AuthLayout title="Forgot password" subtitle="We'll send a reset link to your email">
            {state.error && (
                <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-700 bg-red-600 px-3.5 py-2.5 text-sm text-white">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{state.error}</span>
                </div>
            )}
            {state.success && (
                <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900">
                    <CheckCircle2 className="size-4 shrink-0 text-red-600" />
                    <span>{state.success}</span>
                </div>
            )}
            <form action={submitAction} className="space-y-4">
                <input
                    name="email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-red-200 bg-white px-3.5 py-2.5 text-sm text-red-950 placeholder-red-300 outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                />
                <button
                    type="submit"
                    disabled={isPending}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                >
                    {isPending && <Loader2 className="size-4 animate-spin" />}
                    {isPending ? "Sending..." : "Send reset link"}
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