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
            await discoveryApi.recalculateIcs();
            setBanner({
                error: "",
                success: "Inventory confidence scores refreshed across all active store listings.",
            });
        } catch (err) {
            setBanner({ error: getErrorMessage(err), success: "" });
        }
    };

    const inputClass =
        "w-full rounded-xl border border-red-200 bg-white px-3.5 py-2.5 text-sm text-red-950 placeholder-red-300 outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15";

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
            {/* Header */}
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3.5">
                    <div className="flex size-11 items-center justify-center rounded-xl bg-red-600 text-white">
                        <ShieldCheck className="size-6" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-red-950">
                            Admin Catalog & Store Governance
                        </h1>
                        <p className="mt-0.5 text-xs text-red-700">
                            Manage shared product categories, stock freshness rates, and seller catalog requests
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleTriggerIcsSync}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-red-700"
                >
                    <RefreshCw className="size-3.5" />
                    <span>Refresh Confidence Scores</span>
                </button>
            </section>

            {banner.error && (
                <div className="mt-4 rounded-xl bg-red-600 px-4 py-3 text-sm font-medium text-white">
                    {banner.error}
                </div>
            )}
            {banner.success && (
                <div className="mt-4 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-medium text-red-900">
                    {banner.success}
                </div>
            )}

            {/* Navigation Tabs */}
            <div className="mt-6 flex flex-wrap gap-2 border-b border-red-200 pb-3">
                {[
                    { id: "requests", label: `Approval Queue (${pendingCount} Pending)` },
                    { id: "products", label: `Shared Products (${products.length})` },
                    { id: "categories", label: `Categories & Freshness (${categories.length})` },
                    { id: "stores", label: `Registered Stores (${sellers.length})` },
                ].map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${tab === t.id
                                ? "bg-red-600 text-white"
                                : "bg-white text-red-800 hover:bg-red-100"
                            }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {/* TAB 1: APPROVAL QUEUE */}
            {tab === "requests" && (
                <section className="mt-6 space-y-4">
                    <div className="rounded-xl border border-red-200 bg-white px-4 py-3 text-xs text-red-800">
                        Review requests submitted by sellers when a product or category is not yet in the shared catalog.
                    </div>

                    {requests.length === 0 ? (
                        <div className="rounded-2xl border border-red-200 bg-white p-10 text-center">
                            <p className="text-sm font-semibold text-red-950">
                                No pending catalog requests
                            </p>
                            <p className="mt-1 text-xs text-red-700">
                                When a seller requests a new category or product from their Seller Hub, it will appear here for approval.
                            </p>
                        </div>
                    ) : (
                        requests.map((req) => (
                            <div
                                key={req.request_id}
                                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-white p-5"
                            >
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="rounded-md bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                                            New {req.request_type}
                                        </span>
                                        <span className="text-xs font-semibold text-red-700">
                                            Requested by {req.store_name}
                                        </span>
                                    </div>
                                    <h3 className="mt-1.5 text-base font-bold text-red-950">
                                        {req.request_type === "category"
                                            ? req.proposed_category_name
                                            : `${req.product_name} — ${req.brand}`}
                                    </h3>
                                    {req.description && (
                                        <p className="mt-1 text-xs text-red-800">
                                            Category: <strong>{req.category_name}</strong> · {req.description}
                                        </p>
                                    )}
                                </div>

                                {req.status === "pending" ? (
                                    <div className="flex flex-wrap items-end gap-2.5">
                                        {req.request_type === "category" && (
                                            <div>
                                                <label className="mb-1 block text-[11px] font-semibold text-red-900">
                                                    Freshness Half-Life (Hours)
                                                </label>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={halfLifeOverrides[req.request_id] ?? "72"}
                                                    onChange={(e) =>
                                                        setHalfLifeOverrides({
                                                            ...halfLifeOverrides,
                                                            [req.request_id]: e.target.value,
                                                        })
                                                    }
                                                    className="w-32 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs"
                                                />
                                            </div>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleReviewRequest(req.request_id, "approved")
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700"
                                        >
                                            <Check className="size-3.5" />
                                            <span>Approve</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleReviewRequest(req.request_id, "rejected")
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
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
                </section>
            )}

            {/* TAB 2: SHARED PRODUCTS */}
            {tab === "products" && (
                <section className="mt-6 space-y-6">
                    <form
                        onSubmit={handleCreateProduct}
                        className="rounded-2xl border border-red-200 bg-white p-6"
                    >
                        <div className="mb-4 border-b border-red-100 pb-3">
                            <h2 className="text-base font-bold text-red-950">
                                Add a New Product to the Shared Catalog
                            </h2>
                            <p className="mt-0.5 text-xs text-red-700">
                                Sellers select from these standardized products when listing their store inventory.
                            </p>
                        </div>

                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-4">
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    1. Select Category *
                                </label>
                                <select
                                    required
                                    value={prodForm.categoryId}
                                    onChange={(e) =>
                                        setProdForm({ ...prodForm, categoryId: e.target.value })
                                    }
                                    className={inputClass}
                                >
                                    <option value="">Choose an existing category...</option>
                                    {categories.map((c) => (
                                        <option key={c.category_id} value={c.category_id}>
                                            {c.category_name} ({c.decay_half_life_hours}h half-life)
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="md:col-span-4">
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    2. Standardized Product Name *
                                </label>
                                <input
                                    required
                                    value={prodForm.productName}
                                    onChange={(e) =>
                                        setProdForm({ ...prodForm, productName: e.target.value })
                                    }
                                    placeholder="e.g., Amul Gold Milk 1L"
                                    className={inputClass}
                                />
                            </div>

                            <div className="md:col-span-4">
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    3. Brand Name *
                                </label>
                                <input
                                    required
                                    value={prodForm.brand}
                                    onChange={(e) =>
                                        setProdForm({ ...prodForm, brand: e.target.value })
                                    }
                                    placeholder="e.g., Amul"
                                    className={inputClass}
                                />
                            </div>

                            <div className="md:col-span-8">
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    4. Package Size & Description *
                                </label>
                                <input
                                    required
                                    value={prodForm.description}
                                    onChange={(e) =>
                                        setProdForm({ ...prodForm, description: e.target.value })
                                    }
                                    placeholder="e.g., 1 Litre full-cream pasteurized milk pouch"
                                    className={inputClass}
                                />
                            </div>

                            <div className="flex items-end md:col-span-4">
                                <button
                                    type="submit"
                                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                                >
                                    <Plus className="size-4" />
                                    <span>Add Product to Catalog</span>
                                </button>
                            </div>
                        </div>
                    </form>

                    <div className="rounded-2xl border border-red-200 bg-white">
                        <div className="border-b border-red-100 px-5 py-3.5">
                            <h3 className="text-sm font-bold text-red-950">
                                Approved Shared Products ({products.length})
                            </h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-red-200 bg-red-50 text-xs font-bold text-red-900 uppercase">
                                    <tr>
                                        <th className="px-5 py-3">Product</th>
                                        <th className="px-5 py-3">Brand</th>
                                        <th className="px-5 py-3">Category</th>
                                        <th className="px-5 py-3">Freshness Half-Life</th>
                                        <th className="px-5 py-3 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-red-100">
                                    {products.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="px-5 py-8 text-center text-xs text-red-700"
                                            >
                                                No products added yet. Use the form above to add your first product.
                                            </td>
                                        </tr>
                                    ) : (
                                        products.map((p) => (
                                            <tr key={p.product_id}>
                                                <td className="px-5 py-3">
                                                    <p className="font-semibold text-red-950">
                                                        {p.product_name}
                                                    </p>
                                                    <p className="text-xs text-red-700">
                                                        {p.description}
                                                    </p>
                                                </td>
                                                <td className="px-5 py-3 text-red-800">{p.brand}</td>
                                                <td className="px-5 py-3 text-red-800">
                                                    {p.category_name}
                                                </td>
                                                <td className="px-5 py-3 text-xs font-medium text-red-700">
                                                    {p.decay_half_life_hours} hours
                                                </td>
                                                <td className="px-5 py-3 text-right">
                                                    <button
                                                        type="button"
                                                        title="Delete product"
                                                        onClick={async () => {
                                                            try {
                                                                await catalogApi.deleteProduct(
                                                                    p.product_id
                                                                );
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
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>
            )}

            {/* TAB 3: CATEGORIES & FRESHNESS */}
            {tab === "categories" && (
                <section className="mt-6 space-y-6">
                    {/* Add New Category Card */}
                    <form
                        onSubmit={handleCreateCategory}
                        className="rounded-2xl border border-red-200 bg-white p-6"
                    >
                        <div className="mb-4 border-b border-red-100 pb-3">
                            <h2 className="text-base font-bold text-red-950">
                                Create a New Category
                            </h2>
                            <p className="mt-0.5 text-xs text-red-700">
                                Existing categories are already listed below. Only fill this out to create a brand-new category not listed underneath.
                            </p>
                        </div>

                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-5">
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    New Category Name *
                                </label>
                                <input
                                    required
                                    value={catForm.categoryName}
                                    onChange={(e) =>
                                        setCatForm({ ...catForm, categoryName: e.target.value })
                                    }
                                    placeholder="e.g., Beverages & Juices"
                                    className={inputClass}
                                />
                            </div>

                            <div className="md:col-span-4">
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    Freshness Half-Life (Hours) *
                                </label>
                                <input
                                    type="number"
                                    step="0.5"
                                    min="0.5"
                                    required
                                    value={catForm.decayHalfLifeHours}
                                    onChange={(e) =>
                                        setCatForm({
                                            ...catForm,
                                            decayHalfLifeHours: e.target.value,
                                        })
                                    }
                                    placeholder="e.g., 24"
                                    className={inputClass}
                                />
                                <p className="mt-1 text-[11px] text-red-600">
                                    Hours until confidence drops by 50% (e.g., 6h for produce, 168h for electronics).
                                </p>
                            </div>

                            <div className="flex items-start md:col-span-3 md:pt-6">
                                <button
                                    type="submit"
                                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                                >
                                    <Plus className="size-4" />
                                    <span>Create Category</span>
                                </button>
                            </div>
                        </div>
                    </form>

                    {/* Existing Categories List */}
                    <div>
                        <div className="mb-3 flex items-center justify-between">
                            <h3 className="text-sm font-bold text-red-950">
                                Existing Active Categories ({categories.length})
                            </h3>
                            <span className="text-xs text-red-700">
                                Available when adding products or filtering nearby stock
                            </span>
                        </div>

                        <div className="grid gap-3 md:grid-cols-3">
                            {categories.map((cat) => (
                                <div
                                    key={cat.category_id}
                                    className="flex items-center justify-between rounded-2xl border border-red-200 bg-white p-4"
                                >
                                    <div>
                                        <p className="font-bold text-red-950">{cat.category_name}</p>
                                        <p className="mt-0.5 text-xs text-red-700">
                                            Freshness Half-Life:{" "}
                                            <strong>{cat.decay_half_life_hours} hours</strong>
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        title="Delete category"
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
                </section>
            )}

            {/* TAB 4: REGISTERED STORES */}
            {tab === "stores" && (
                <section className="mt-6 overflow-x-auto rounded-2xl border border-red-200 bg-white">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-red-200 bg-red-50 text-xs font-bold text-red-900 uppercase">
                            <tr>
                                <th className="px-5 py-3">Store Name</th>
                                <th className="px-5 py-3">DIGIPIN</th>
                                <th className="px-5 py-3">Owner</th>
                                <th className="px-5 py-3">Reliability</th>
                                <th className="px-5 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-red-100">
                            {sellers.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-5 py-8 text-center text-xs text-red-700"
                                    >
                                        No stores registered yet.
                                    </td>
                                </tr>
                            ) : (
                                sellers.map((s) => (
                                    <tr key={s.seller_id}>
                                        <td className="px-5 py-3 font-bold text-red-950">
                                            {s.store_name}
                                        </td>
                                        <td className="px-5 py-3 font-mono text-xs text-red-700">
                                            {s.digipin}
                                        </td>
                                        <td className="px-5 py-3 text-xs text-red-800">
                                            {s.first_name} {s.last_name} ({s.email})
                                        </td>
                                        <td className="px-5 py-3 font-semibold text-red-900">
                                            {Number(s.seller_confidence).toFixed(0)}%
                                        </td>
                                        <td className="px-5 py-3 text-xs font-bold">
                                            {s.is_open ? "OPEN" : "CLOSED"}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </section>
            )}
        </main>
    );
}