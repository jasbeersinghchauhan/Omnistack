import { useEffect, useState } from "react";
import { ShieldCheck, Check, X, Plus, Trash2, RefreshCw, Loader2 } from "lucide-react";
import {
    catalogApi,
    catalogRequestApi,
    discoveryApi,
    sellerApi,
} from "../api/omnistock.api";
import { getErrorMessage } from "../api/auth.api";

export default function AdminDashboard() {
    const [tab, setTab] = useState("requests");
    const [requests, setRequests] = useState([]);
    const [categories, setCategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [sellers, setSellers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [banner, setBanner] = useState({ error: "", success: "" });
    const [reloadKey, setReloadKey] = useState(0);

    const [catForm, setCatForm] = useState({ categoryName: "", decayHalfLifeHours: "72" });
    const [prodForm, setProdForm] = useState({
        categoryId: "",
        productName: "",
        brand: "",
        description: "",
        imageLink: "",
    });
    const [halfLifeOverrides, setHalfLifeOverrides] = useState({});

    useEffect(() => {
        let active = true;

        Promise.all([
            catalogRequestApi.getAll(),
            catalogApi.getCategories(),
            catalogApi.getProducts(),
            sellerApi.getAll(),
        ])
            .then(([reqs, cats, prods, storeList]) => {
                if (!active) return;
                setRequests(reqs);
                setCategories(cats);
                setProducts(prods);
                setSellers(storeList);
            })
            .catch((err) => {
                if (active) setBanner({ error: getErrorMessage(err), success: "" });
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reloadKey]);

    const triggerReload = () => {
        setLoading(true);
        setReloadKey((k) => k + 1);
    };

    const handleReviewRequest = async (requestId, status) => {
        setBanner({ error: "", success: "" });
        try {
            const halfLife = Number(halfLifeOverrides[requestId] || 72);
            const res = await catalogRequestApi.review(requestId, {
                status,
                decayHalfLifeHours: halfLife,
            });
            setBanner({ error: "", success: res.message });
            triggerReload();
        } catch (err) {
            setBanner({ error: getErrorMessage(err), success: "" });
        }
    };

    const handleCreateCategory = async (e) => {
        e.preventDefault();
        setBanner({ error: "", success: "" });
        try {
            const res = await catalogApi.createCategory({
                categoryName: catForm.categoryName,
                decayHalfLifeHours: Number(catForm.decayHalfLifeHours),
            });
            setCatForm({ categoryName: "", decayHalfLifeHours: "72" });
            setBanner({ error: "", success: res.message });
            triggerReload();
        } catch (err) {
            setBanner({ error: getErrorMessage(err), success: "" });
        }
    };

    const handleCreateProduct = async (e) => {
        e.preventDefault();
        setBanner({ error: "", success: "" });
        try {
            const res = await catalogApi.createProduct({
                ...prodForm,
                imageLink: prodForm.imageLink || undefined,
            });
            setProdForm({
                categoryId: "",
                productName: "",
                brand: "",
                description: "",
                imageLink: "",
            });
            setBanner({ error: "", success: res.message });
            triggerReload();
        } catch (err) {
            setBanner({ error: getErrorMessage(err), success: "" });
        }
    };

    const handleTriggerIcsSync = async () => {
        setBanner({ error: "", success: "" });
        try {
            const res = await discoveryApi.recalculateIcs();
            setBanner({ error: "", success: `${res.message} (Job #${res.jobId})` });
        } catch (err) {
            setBanner({ error: getErrorMessage(err), success: "" });
        }
    };

    const inputClass =
        "w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-sm text-red-950 placeholder-red-300 outline-none focus:border-red-600";

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <Loader2 className="size-8 animate-spin text-red-600" />
            </div>
        );
    }

    const pendingCount = requests.filter((r) => r.status === "pending").length;

    return (
        <main className="mx-auto max-w-6xl px-4 py-8 text-red-950">
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-red-600 text-white">
                        <ShieldCheck className="size-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-red-950">
                            Admin Centralized Catalog & Governance
                        </h1>
                        <p className="text-xs text-red-700">
                            Standardized taxonomy, decay half-lives, and seller catalog approvals
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleTriggerIcsSync}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700"
                >
                    <RefreshCw className="size-3.5" />
                    <span>Run BullMQ ICS Decay Sync</span>
                </button>
            </section>

            {banner.error && (
                <div className="mt-4 rounded-xl bg-red-600 px-4 py-3 text-sm text-white">
                    {banner.error}
                </div>
            )}
            {banner.success && (
                <div className="mt-4 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-medium text-red-900">
                    {banner.success}
                </div>
            )}

            <div className="mt-6 flex flex-wrap gap-2 border-b border-red-200 pb-3">
                {[
                    { id: "requests", label: `Approval Queue (${pendingCount} Pending)` },
                    { id: "products", label: `Catalog Products (${products.length})` },
                    { id: "categories", label: `Categories & Decay (${categories.length})` },
                    { id: "stores", label: `Registered Stores (${sellers.length})` },
                ].map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === t.id
                                ? "bg-red-600 text-white"
                                : "bg-white text-red-800 hover:bg-red-100"
                            }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {tab === "requests" && (
                <div className="mt-6 space-y-3">
                    {requests.length === 0 ? (
                        <p className="rounded-2xl border border-red-200 bg-white p-8 text-center text-sm text-red-700">
                            No seller catalog requests found.
                        </p>
                    ) : (
                        requests.map((req) => (
                            <div
                                key={req.request_id}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-white p-5"
                            >
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                                            {req.request_type}
                                        </span>
                                        <span className="text-xs font-semibold text-red-700">
                                            Submitted by {req.store_name}
                                        </span>
                                    </div>
                                    <h3 className="mt-1.5 text-base font-bold text-red-950">
                                        {req.request_type === "category"
                                            ? req.proposed_category_name
                                            : `${req.product_name} — ${req.brand}`}
                                    </h3>
                                    {req.description && (
                                        <p className="mt-1 text-xs text-red-800">
                                            {req.category_name}: {req.description}
                                        </p>
                                    )}
                                </div>

                                {req.status === "pending" ? (
                                    <div className="flex flex-wrap items-center gap-2">
                                        {req.request_type === "category" && (
                                            <input
                                                type="number"
                                                min="1"
                                                placeholder="Half-life (hrs)"
                                                value={halfLifeOverrides[req.request_id] ?? "72"}
                                                onChange={(e) =>
                                                    setHalfLifeOverrides({
                                                        ...halfLifeOverrides,
                                                        [req.request_id]: e.target.value,
                                                    })
                                                }
                                                className="w-28 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs"
                                            />
                                        )}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleReviewRequest(req.request_id, "approved")
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                                        >
                                            <Check className="size-3.5" />
                                            <span>Approve</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleReviewRequest(req.request_id, "rejected")
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                                        >
                                            <X className="size-3.5" />
                                            <span>Reject</span>
                                        </button>
                                    </div>
                                ) : (
                                    <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-800 uppercase">
                                        {req.status}
                                    </span>
                                )}
                            </div>
                        ))
                    )}
                </div>
            )}

            {tab === "products" && (
                <div className="mt-6 space-y-6">
                    <form
                        onSubmit={handleCreateProduct}
                        className="grid gap-3 rounded-2xl border border-red-200 bg-white p-5 md:grid-cols-12"
                    >
                        <div className="md:col-span-3">
                            <select
                                required
                                value={prodForm.categoryId}
                                onChange={(e) =>
                                    setProdForm({ ...prodForm, categoryId: e.target.value })
                                }
                                className={inputClass}
                            >
                                <option value="">Category...</option>
                                {categories.map((c) => (
                                    <option key={c.category_id} value={c.category_id}>
                                        {c.category_name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="md:col-span-3">
                            <input
                                required
                                value={prodForm.productName}
                                onChange={(e) =>
                                    setProdForm({ ...prodForm, productName: e.target.value })
                                }
                                placeholder="Product name"
                                className={inputClass}
                            />
                        </div>
                        <div className="md:col-span-2">
                            <input
                                required
                                value={prodForm.brand}
                                onChange={(e) =>
                                    setProdForm({ ...prodForm, brand: e.target.value })
                                }
                                placeholder="Brand"
                                className={inputClass}
                            />
                        </div>
                        <div className="md:col-span-2">
                            <input
                                required
                                value={prodForm.description}
                                onChange={(e) =>
                                    setProdForm({ ...prodForm, description: e.target.value })
                                }
                                placeholder="Description"
                                className={inputClass}
                            />
                        </div>
                        <button
                            type="submit"
                            className="flex items-center justify-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 md:col-span-2"
                        >
                            <Plus className="size-4" />
                            <span>Add Product</span>
                        </button>
                    </form>

                    <div className="overflow-x-auto rounded-2xl border border-red-200 bg-white">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-red-200 bg-red-50 text-xs font-bold text-red-900 uppercase">
                                <tr>
                                    <th className="px-4 py-3">Product</th>
                                    <th className="px-4 py-3">Brand</th>
                                    <th className="px-4 py-3">Category</th>
                                    <th className="px-4 py-3">Half-Life</th>
                                    <th className="px-4 py-3 text-right">Remove</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-red-100">
                                {products.map((p) => (
                                    <tr key={p.product_id}>
                                        <td className="px-4 py-3 font-semibold text-red-950">
                                            {p.product_name}
                                        </td>
                                        <td className="px-4 py-3 text-red-800">{p.brand}</td>
                                        <td className="px-4 py-3 text-red-800">{p.category_name}</td>
                                        <td className="px-4 py-3 text-xs text-red-700">
                                            {p.decay_half_life_hours}h
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <button
                                                type="button"
                                                onClick={async () => {
                                                    try {
                                                        await catalogApi.deleteProduct(p.product_id);
                                                        triggerReload();
                                                    } catch (err) {
                                                        setBanner({
                                                            error: getErrorMessage(err),
                                                            success: "",
                                                        });
                                                    }
                                                }}
                                                className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                                            >
                                                <Trash2 className="size-3.5" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === "categories" && (
                <div className="mt-6 space-y-6">
                    <form
                        onSubmit={handleCreateCategory}
                        className="grid gap-3 rounded-2xl border border-red-200 bg-white p-5 md:grid-cols-12"
                    >
                        <div className="md:col-span-6">
                            <input
                                required
                                value={catForm.categoryName}
                                onChange={(e) =>
                                    setCatForm({ ...catForm, categoryName: e.target.value })
                                }
                                placeholder="Category name (e.g., Fresh Vegetables & Fruits)"
                                className={inputClass}
                            />
                        </div>
                        <div className="md:col-span-3">
                            <input
                                type="number"
                                step="0.5"
                                min="0.5"
                                required
                                value={catForm.decayHalfLifeHours}
                                onChange={(e) =>
                                    setCatForm({ ...catForm, decayHalfLifeHours: e.target.value })
                                }
                                placeholder="Half-life in hours (e.g., 6)"
                                className={inputClass}
                            />
                        </div>
                        <button
                            type="submit"
                            className="flex items-center justify-center gap-1 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 md:col-span-3"
                        >
                            <Plus className="size-4" />
                            <span>Create Category</span>
                        </button>
                    </form>

                    <div className="grid gap-3 md:grid-cols-3">
                        {categories.map((cat) => (
                            <div
                                key={cat.category_id}
                                className="flex items-center justify-between rounded-2xl border border-red-200 bg-white p-4"
                            >
                                <div>
                                    <p className="font-bold text-red-950">{cat.category_name}</p>
                                    <p className="text-xs text-red-700">
                                        Freshness Half-Life:{" "}
                                        <strong>{cat.decay_half_life_hours} hours</strong>
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        try {
                                            await catalogApi.deleteCategory(cat.category_id);
                                            triggerReload();
                                        } catch (err) {
                                            setBanner({
                                                error: getErrorMessage(err),
                                                success: "",
                                            });
                                        }
                                    }}
                                    className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                                >
                                    <Trash2 className="size-3.5" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tab === "stores" && (
                <div className="mt-6 overflow-x-auto rounded-2xl border border-red-200 bg-white">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-red-200 bg-red-50 text-xs font-bold text-red-900 uppercase">
                            <tr>
                                <th className="px-4 py-3">Store</th>
                                <th className="px-4 py-3">DIGIPIN</th>
                                <th className="px-4 py-3">Owner</th>
                                <th className="px-4 py-3">Confidence</th>
                                <th className="px-4 py-3">Presence</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-red-100">
                            {sellers.map((s) => (
                                <tr key={s.seller_id}>
                                    <td className="px-4 py-3 font-bold text-red-950">
                                        {s.store_name}
                                    </td>
                                    <td className="px-4 py-3 font-mono text-xs text-red-700">
                                        {s.digipin}
                                    </td>
                                    <td className="px-4 py-3 text-xs text-red-800">
                                        {s.first_name} {s.last_name} ({s.email})
                                    </td>
                                    <td className="px-4 py-3 font-semibold text-red-900">
                                        {Number(s.seller_confidence).toFixed(0)}%
                                    </td>
                                    <td className="px-4 py-3 text-xs font-bold">
                                        {s.is_open ? "OPEN" : "CLOSED"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </main>
    );
}