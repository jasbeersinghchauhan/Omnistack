import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import AuthLayout from "../components/AuthLayout";
import { authApi, getErrorMessage } from "../api/auth.api";

export default function VerifyEmail() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");
    const calledRef = useRef(false);
    const [asyncState, setAsyncState] = useState({
        status: "loading",
        message: "Verifying your email...",
    });

    useEffect(() => {
        if (!token || calledRef.current) return;
        calledRef.current = true;

        authApi
            .verifyEmail(token)
            .then((res) => setAsyncState({ status: "success", message: res.message }))
            .catch((err) => setAsyncState({ status: "error", message: getErrorMessage(err) }));
    }, [token]);

    const state = !token
        ? { status: "error", message: "Missing verification token." }
        : asyncState;

    return (
        <AuthLayout title="Email Verification">
            <div className="flex flex-col items-center gap-3 text-center">
                {state.status === "loading" && <Loader2 className="size-8 animate-spin text-red-600" />}
                {state.status === "success" && <CheckCircle2 className="size-8 text-red-600" />}
                {state.status === "error" && <AlertCircle className="size-8 text-red-700" />}
                <p
                    className={`text-sm ${state.status === "error" ? "font-medium text-red-700" : "text-red-900"
                        }`}
                >
                    {state.message}
                </p>
                <Link
                    to="/login"
                    className="mt-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
                >
                    Continue to Sign In
                </Link>
            </div>
        </AuthLayout>
    );
}