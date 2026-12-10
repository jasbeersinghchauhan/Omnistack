import { useActionState } from "react";
import { Link } from "react-router";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { authApi, getErrorMessage } from "../api/auth.api";

export default function Register() {
    const [state, submitAction, isPending] = useActionState(
        async (_prev, formData) => {
            const payload = {
                firstName: formData.get("firstName")?.toString().trim(),
                lastName: formData.get("lastName")?.toString().trim(),
                email: formData.get("email")?.toString().trim(),
                phoneNumber: formData.get("phoneNumber")?.toString().trim() || undefined,
                password: formData.get("password")?.toString(),
            };

            try {
                const res = await authApi.register(payload);
                return { error: "", success: res.message };
            } catch (err) {
                return { error: getErrorMessage(err), success: "" };
            }
        },
        { error: "", success: "" }
    );

    const inputClass =
        "w-full rounded-lg border border-red-200 bg-white px-3.5 py-2.5 text-sm text-red-950 placeholder-red-300 outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15";

    return (
        <AuthLayout title="Create an account" subtitle="Join OmniStock for real-time local store stock">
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
                <div className="grid grid-cols-2 gap-3">
                    <input name="firstName" required placeholder="First name" className={inputClass} />
                    <input name="lastName" required placeholder="Last name" className={inputClass} />
                </div>

                <input name="email" type="email" required placeholder="Email address" className={inputClass} />
                <input
                    name="phoneNumber"
                    placeholder="Phone (optional, +919876543210)"
                    className={inputClass}
                />

                <div>
                    <input
                        name="password"
                        type="password"
                        required
                        placeholder="Password"
                        className={inputClass}
                    />
                    <p className="mt-1.5 text-xs text-red-600">
                        8–32 chars with uppercase, lowercase, number, and symbol (@$!%*?&#).
                    </p>
                </div>

                <button
                    type="submit"
                    disabled={isPending}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {isPending && <Loader2 className="size-4 animate-spin" />}
                    {isPending ? "Creating account..." : "Create account"}
                </button>
            </form>

            <p className="mt-6 text-center text-sm text-red-700">
                Already have an account?{" "}
                <Link to="/login" className="font-semibold text-red-600 hover:text-red-800">
                    Sign in
                </Link>
            </p>
        </AuthLayout>
    );
}