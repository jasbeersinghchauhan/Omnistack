import { Link, useNavigate } from "react-router";
import { MapPin, Store, ShieldCheck, LogOut, Search } from "lucide-react";
import { useAuth } from "../context/useAuth.js";

export default function Navbar() {
    const { user, isAuthenticated, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate("/login");
    };

    return (
        <header className="sticky top-0 z-30 border-b border-red-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                <Link to="/" className="flex items-center gap-2 text-lg font-bold text-red-700">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-red-600 text-white">
                        <MapPin className="size-4" />
                    </span>
                    <span className="tracking-tight text-red-950">
                        Omni<span className="text-red-600">Stock</span>
                    </span>
                </Link>

                <nav className="flex flex-wrap items-center gap-4 text-sm font-medium">
                    <Link
                        to="/discover"
                        className="flex items-center gap-1.5 text-red-800 transition hover:text-red-600"
                    >
                        <Search className="size-4 text-red-600" />
                        <span>Discover Nearby</span>
                    </Link>

                    {isAuthenticated && (
                        <Link
                            to="/seller"
                            className="flex items-center gap-1.5 text-red-800 transition hover:text-red-600"
                        >
                            <Store className="size-4 text-red-600" />
                            <span>{user?.role === "customer" ? "Open a Store" : "Seller Hub"}</span>
                        </Link>
                    )}

                    {isAuthenticated && user?.role === "admin" && (
                        <Link
                            to="/admin"
                            className="flex items-center gap-1.5 text-red-800 transition hover:text-red-600"
                        >
                            <ShieldCheck className="size-4 text-red-600" />
                            <span>Admin Catalog</span>
                        </Link>
                    )}

                    {isAuthenticated ? (
                        <div className="flex items-center gap-3 border-l border-red-200 pl-4">
                            <span className="text-xs text-red-800">
                                {user.firstName}{" "}
                                <span className="rounded-md border border-red-200 bg-red-50 px-1.5 py-0.5 font-semibold text-red-700 uppercase">
                                    {user.role}
                                </span>
                            </span>
                            <button
                                onClick={handleLogout}
                                className="flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50"
                            >
                                <LogOut className="size-3.5" />
                                <span>Logout</span>
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <Link
                                to="/login"
                                className="rounded-lg px-3 py-1.5 text-red-700 transition hover:bg-red-50"
                            >
                                Sign in
                            </Link>
                            <Link
                                to="/register"
                                className="rounded-lg bg-red-600 px-3.5 py-1.5 font-semibold text-white transition hover:bg-red-700"
                            >
                                Register
                            </Link>
                        </div>
                    )}
                </nav>
            </div>
        </header>
    );
}