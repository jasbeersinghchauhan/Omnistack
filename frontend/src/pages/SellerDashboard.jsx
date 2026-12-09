import { useEffect, useState } from "react";
import {
    Store,
    Power,
    Plus,
    CheckCircle2,
    History,
    Send,
    Loader2,
    Crosshair,
    RefreshCw,
} from "lucide-react";
import { catalogApi, catalogRequestApi, inventoryApi, sellerApi } from "../api/omnistock.api";
import { getErrorMessage } from "../api/auth.api";
import { useAuth } from "../context/useAuth";
import IcsBadge from "../components/IcsBadge";

export default function SellerDashboard() {
    const { promoteToSeller } = useAuth();
    const [seller, setSeller] = useState(null);
    const [needsOnboarding, setNeedsOnboarding] = useState(false);
    const [loading, setLoading] = useState(true);
    const [banner, setBanner] = useState({ error: "", success: "" });
    const [reloadKey, setReloadKey] = useState(0);

    const [onboardForm, setOnboardForm] = useState({
        storeName: "",
        digipin: "39J49LL8T4",
        addressText: "",
        latitude: "30.2686",
        longitude: "77.9947",
    });

    const [tab, setTab] = useState("inventory");
    const [inventory, setInventory] = useState([]);
    const [catalogProducts, setCatalogProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [myRequests, setMyRequests] = useState([]);

    const [newItem, setNewItem] = useState({ productId: "", price: "", stockQuantity: "" });
    const [edits, setEdits] = useState({});
    const [auditModal, setAuditModal] = useState({ open: false, productName: "", rows: [] });

    const [reqType, setReqType] = useState("product");
    const [reqForm, setReqForm] = useState({
        proposedCategoryName: "",
        categoryId: "",
        productName: "",
        brand: "",
        description: "",
        imageLink: "",
    });

    useEffect(() => {
        let active = true;

        (async () => {
            try {
                const storeProfile = await sellerApi.getMe();
                if (!active) return;

                setSeller(storeProfile);
                setNeedsOnboarding(false);

                const [invList, prodList, catList, reqList] = await Promise.all([
                    inventoryApi.getMine(),
                    catalogApi.getProducts(),
                    catalogApi.getCategories(),
                    catalogRequestApi.getMine(),
                ]);
                if (!active) return;

                setInventory(invList);
                setCatalogProducts(prodList);
                setCategories(catList);
                setMyRequests(reqList);

                const initialEdits = {};
                invList.forEach((item) => {
                    initialEdits[item.seller_product_id] = {
                        price: item.price,
                        stockQuantity: item.stock_quantity,
                    };
                });
                setEdits(initialEdits);
            } catch (err) {
                if (!active) return;
                if (err?.response?.status === 404) {
                    setNeedsOnboarding(true);
                } else {
                    setBanner({ error: getErrorMessage(err), success: "" });
                }
            } finally {
                if (active) setLoading(false);
            }
        })();

        return () => {
            active = false;
        };
    }, [reloadKey]);

    const triggerReload = () => {
        setLoading(true);
        setReloadKey((k) => k + 1);
    };

    const handleOnboardSubmit = async (e) => {
        e.preventDefault();
        setBanner({ error: "", success: "" });
        try {
            const res = await sellerApi.onboard({
                storeName: onboardForm.storeName,
                digipin: onboardForm.digipin,
                addressText: onboardForm.addressText,
                latitude: Number(onboardForm.latitude),
                longitude: Number(onboardForm.longitude),
            });
            await promoteToSeller();
            setBanner({ error: "", success: res.message });
            triggerReload();
        } catch (err) {
            setBanner({ error: getErrorMessage(err), success: "" });
        }
    };

    const handleTogglePresence = async () => {
        setBanner({ error: "", success: "" });
        try {
            const res = await sellerApi.setPresence(!seller.is_open);
            setSeller((prev) => ({ ...prev, is_open: res.presence.is_open }));
            setBanner({
                error: "",
                success: `Store is now ${res.presence.is_open ? "OPEN" : "CLOSED"} to nearby shoppers.`,
            });
        } catch (err) {
            setBanner({ error: getErrorMessage(err), success: "" });
        }
    };

    const handleAddInventory = async (e) => {
        e.preventDefault();
        setBanner({ error: "", success: "" });
        try {
            const res = await inventoryApi.addItem({
                productId: newItem.productId,
                price: Number(newItem.price),
                stockQuantity: Number(newItem.stockQuantity),
                currencyCode: "INR",
            });
            setNewItem({ productId: "", price: "", stockQuantity: "" });
            setBanner({ error: "", success: res.message });
            triggerReload();
        } catch (err) {
            setBanner({ error: getErrorMessage(err), success: "" });
        }
    };

    const handleSaveRow = async (sellerProductId) => {
        setBanner({ error: "", success: "" });
        const draft = edits[sellerProductId];
        try {
            const res = await inventoryApi.updateItem(sellerProductId, {
                price: Number(draft.price),
                stockQuantity: Number(draft.stockQuantity),
            });
            setBanner({ error: "", success: res.message });
            triggerReload();
        } catch (err) {
            setBanner({ error: getErrorMessage(err), success: "" });
        }
    };

    const handleConfirmFresh = async (sellerProductId) => {
        setBanner({ error: "", success: "" });
        try {
            const res = await inventoryApi.confirmFreshness(sellerProductId);
            setBanner({ error: "", success: res.message });
            triggerReload();
        } catch (err) {
            setBanner({ error: getErrorMessage(err), success: "" });
        }
    };

    const handleViewHistory = async (item) => {
        try {
            const rows = await inventoryApi.getHistory(item.seller_product_id);
            setAuditModal({ open: true, productName: item.product_name, rows });
        } catch (err) {
            setBanner({ error: getErrorMessage(err), success: "" });
        }
    };

    const handleCatalogRequestSubmit = async (e) => {
        e.preventDefault();
        setBanner({ error: "", success: "" });
        try {
            const payload =
                reqType === "category"
                    ? { requestType: "category", proposedCategoryName: reqForm.proposedCategoryName }
                    : {
                        requestType: "product",
                        categoryId: reqForm.categoryId,
                        productName: reqForm.productName,
                        brand: reqForm.brand,
                        description: reqForm.description,
                        imageLink: reqForm.imageLink || undefined,
                    };
            const res = await catalogRequestApi.submit(payload);
            setReqForm({
                proposedCategoryName: "",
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

    const inputClass =
        "w-full rounded-xl border border-red-200 bg-white px-3.5 py-2.5 text-sm text-red-950 placeholder-red-300 outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15";

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <Loader2 className="size-8 animate-spin text-red-600" />
            </div>
        );
    }

    if (needsOnboarding) {
        return (
            <main className="mx-auto max-w-xl px-4 py-10 text-red-950">
                <div className="rounded-2xl border border-red-200 bg-white p-8 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="flex size-11 items-center justify-center rounded-xl bg-red-600 text-white">
                            <Store className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-red-950">Register Your Physical Store</h1>
                            <p className="text-xs text-red-700">
                                Enter your shop location so nearby shoppers can discover your in-stock items.
                            </p>
                        </div>
                    </div>

                    {banner.error && (
                        <p className="mt-4 rounded-xl bg-red-600 px-3.5 py-2.5 text-sm text-white">
                            {banner.error}
                        </p>
                    )}

                    <form onSubmit={handleOnboardSubmit} className="mt-6 space-y-4">
                        <div>
                            <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                Store Name *
                            </label>
                            <input
                                required
                                value={onboardForm.storeName}
                                onChange={(e) =>
                                    setOnboardForm({ ...onboardForm, storeName: e.target.value })
                                }
                                placeholder="e.g., Doon Fresh Mart"
                                className={inputClass}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    10-Character DIGIPIN *
                                </label>
                                <input
                                    required
                                    maxLength={10}
                                    value={onboardForm.digipin}
                                    onChange={(e) =>
                                        setOnboardForm({
                                            ...onboardForm,
                                            digipin: e.target.value.toUpperCase(),
                                        })
                                    }
                                    placeholder="39J49LL8T4"
                                    className={`${inputClass} font-mono uppercase`}
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    Street / Area Landmark
                                </label>
                                <input
                                    value={onboardForm.addressText}
                                    onChange={(e) =>
                                        setOnboardForm({ ...onboardForm, addressText: e.target.value })
                                    }
                                    placeholder="Subhash Nagar, Dehradun"
                                    className={inputClass}
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    Latitude *
                                </label>
                                <input
                                    type="number"
                                    step="any"
                                    required
                                    value={onboardForm.latitude}
                                    onChange={(e) =>
                                        setOnboardForm({ ...onboardForm, latitude: e.target.value })
                                    }
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    Longitude *
                                </label>
                                <input
                                    type="number"
                                    step="any"
                                    required
                                    value={onboardForm.longitude}
                                    onChange={(e) =>
                                        setOnboardForm({ ...onboardForm, longitude: e.target.value })
                                    }
                                    className={inputClass}
                                />
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    navigator.geolocation?.getCurrentPosition((pos) => {
                                        setOnboardForm((prev) => ({
                                            ...prev,
                                            latitude: pos.coords.latitude.toFixed(6),
                                            longitude: pos.coords.longitude.toFixed(6),
                                        }));
                                    });
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                                <Crosshair className="size-3.5" />
                                <span>Fill Current GPS</span>
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    setOnboardForm((prev) => ({
                                        ...prev,
                                        latitude: "30.2686",
                                        longitude: "77.9947",
                                    }))
                                }
                                className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                            >
                                Preset: GEHU Dehradun
                            </button>
                        </div>

                        <button
                            type="submit"
                            className="w-full rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                        >
                            Create Store Profile
                        </button>
                    </form>
                </div>
            </main>
        );
    }

    return (
        <main className="mx-auto max-w-6xl px-4 py-8 text-red-950">
            {/* Store Header Card */}
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h1 className="text-2xl font-bold text-red-950">{seller.store_name}</h1>
                        <span className="rounded-md border border-red-200 bg-red-50 px-2 py-0.5 font-mono text-xs font-bold text-red-700">
                            {seller.digipin}
                        </span>
                    </div>
                    <p className="mt-1 text-xs text-red-700">
                        {seller.address_text ||
                            `${Number(seller.latitude).toFixed(4)}, ${Number(seller.longitude).toFixed(4)}`}{" "}
                        · Seller Reliability:{" "}
                        <strong>{Number(seller.seller_confidence).toFixed(0)}%</strong>
                    </p>
                </div>

                <button
                    type="button"
                    onClick={handleTogglePresence}
                    className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${seller.is_open
                            ? "border-red-700 bg-red-600 text-white hover:bg-red-700"
                            : "border-red-300 bg-white text-red-700 hover:bg-red-50"
                        }`}
                >
                    <Power className="size-4" />
                    <span>{seller.is_open ? "Store Open (Visible to Shoppers)" : "Store Closed (Hidden)"}</span>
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

            {/* Tabs */}
            <div className="mt-6 flex gap-2 border-b border-red-200 pb-3">
                <button
                    type="button"
                    onClick={() => setTab("inventory")}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${tab === "inventory"
                            ? "bg-red-600 text-white"
                            : "bg-white text-red-800 hover:bg-red-100"
                        }`}
                >
                    Store Inventory ({inventory.length})
                </button>
                <button
                    type="button"
                    onClick={() => setTab("requests")}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${tab === "requests"
                            ? "bg-red-600 text-white"
                            : "bg-white text-red-800 hover:bg-red-100"
                        }`}
                >
                    Request Missing Catalog Item ({myRequests.length})
                </button>
            </div>

            {tab === "inventory" ? (
                <div className="mt-6 space-y-6">
                    {/* Add Product From Approved Catalog */}
                    <form
                        onSubmit={handleAddInventory}
                        className="rounded-2xl border border-red-200 bg-white p-6"
                    >
                        <div className="mb-4 border-b border-red-100 pb-3">
                            <h2 className="text-base font-bold text-red-950">
                                Add a Product to Your Store Stock
                            </h2>
                            <p className="mt-0.5 text-xs text-red-700">
                                Pick an approved product from the dropdown, then enter your store price and available units.
                            </p>
                        </div>

                        <div className="grid gap-4 md:grid-cols-12">
                            <div className="md:col-span-5">
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    1. Select Approved Product *
                                </label>
                                <select
                                    required
                                    value={newItem.productId}
                                    onChange={(e) =>
                                        setNewItem({ ...newItem, productId: e.target.value })
                                    }
                                    className={inputClass}
                                >
                                    <option value="">Choose from shared catalog...</option>
                                    {catalogProducts.map((p) => (
                                        <option key={p.product_id} value={p.product_id}>
                                            {p.product_name} — {p.brand} ({p.category_name})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="md:col-span-2">
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    2. Selling Price (INR) *
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    required
                                    value={newItem.price}
                                    onChange={(e) =>
                                        setNewItem({ ...newItem, price: e.target.value })
                                    }
                                    placeholder="e.g., 65"
                                    className={inputClass}
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    3. Available Units *
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    required
                                    value={newItem.stockQuantity}
                                    onChange={(e) =>
                                        setNewItem({ ...newItem, stockQuantity: e.target.value })
                                    }
                                    placeholder="e.g., 20"
                                    className={inputClass}
                                />
                            </div>

                            <div className="flex items-end md:col-span-3">
                                <button
                                    type="submit"
                                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                                >
                                    <Plus className="size-4" />
                                    <span>Add to Store</span>
                                </button>
                            </div>
                        </div>
                    </form>

                    {/* Existing Store Inventory Table */}
                    <div className="rounded-2xl border border-red-200 bg-white">
                        <div className="border-b border-red-100 px-5 py-3.5">
                            <h3 className="text-sm font-bold text-red-950">
                                Your Current Store Stock ({inventory.length})
                            </h3>
                            <p className="mt-0.5 text-xs text-red-700">
                                Update quantities or click <strong>Verify</strong> to confirm your stock count is still accurate and keep your confidence score high.
                            </p>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-red-200 bg-red-50 text-xs font-bold text-red-900 uppercase">
                                    <tr>
                                        <th className="px-5 py-3">Product</th>
                                        <th className="px-5 py-3">Freshness Half-Life</th>
                                        <th className="px-5 py-3">Price (INR)</th>
                                        <th className="px-5 py-3">Quantity</th>
                                        <th className="px-5 py-3">Confidence Score</th>
                                        <th className="px-5 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-red-100">
                                    {inventory.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="px-5 py-8 text-center text-xs text-red-700"
                                            >
                                                Your store has no listed products yet. Add an approved product using the form above.
                                            </td>
                                        </tr>
                                    ) : (
                                        inventory.map((item) => {
                                            const draft = edits[item.seller_product_id] || {
                                                price: item.price,
                                                stockQuantity: item.stock_quantity,
                                            };
                                            return (
                                                <tr key={item.seller_product_id}>
                                                    <td className="px-5 py-3">
                                                        <p className="font-bold text-red-950">
                                                            {item.product_name}
                                                        </p>
                                                        <p className="text-xs text-red-600">
                                                            {item.brand} · {item.category_name}
                                                        </p>
                                                    </td>
                                                    <td className="px-5 py-3 text-xs font-medium text-red-800">
                                                        {item.decay_half_life_hours} hours
                                                    </td>
                                                    <td className="px-5 py-3">
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            value={draft.price}
                                                            onChange={(e) =>
                                                                setEdits({
                                                                    ...edits,
                                                                    [item.seller_product_id]: {
                                                                        ...draft,
                                                                        price: e.target.value,
                                                                    },
                                                                })
                                                            }
                                                            className="w-24 rounded-lg border border-red-200 px-2.5 py-1 text-sm"
                                                        />
                                                    </td>
                                                    <td className="px-5 py-3">
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={draft.stockQuantity}
                                                            onChange={(e) =>
                                                                setEdits({
                                                                    ...edits,
                                                                    [item.seller_product_id]: {
                                                                        ...draft,
                                                                        stockQuantity:
                                                                            e.target.value,
                                                                    },
                                                                })
                                                            }
                                                            className="w-20 rounded-lg border border-red-200 px-2.5 py-1 text-sm"
                                                        />
                                                    </td>
                                                    <td className="px-5 py-3">
                                                        <IcsBadge
                                                            score={item.inventory_confidence_score}
                                                            compact
                                                        />
                                                    </td>
                                                    <td className="px-5 py-3">
                                                        <div className="flex items-center justify-end gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    handleSaveRow(
                                                                        item.seller_product_id
                                                                    )
                                                                }
                                                                className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                                                            >
                                                                Save
                                                            </button>
                                                            <button
                                                                type="button"
                                                                title="Confirm stock is still accurate"
                                                                onClick={() =>
                                                                    handleConfirmFresh(
                                                                        item.seller_product_id
                                                                    )
                                                                }
                                                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                                                            >
                                                                <RefreshCw className="size-3" />
                                                                <span>Verify</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                title="View stock & price change history"
                                                                onClick={() =>
                                                                    handleViewHistory(item)
                                                                }
                                                                className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                                                            >
                                                                <History className="size-3.5" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="mt-6 grid gap-6 md:grid-cols-12">
                    <form
                        onSubmit={handleCatalogRequestSubmit}
                        className="space-y-4 rounded-2xl border border-red-200 bg-white p-6 md:col-span-6"
                    >
                        <div className="border-b border-red-100 pb-3">
                            <h2 className="text-base font-bold text-red-950">
                                Request a New Shared Catalog Entry
                            </h2>
                            <p className="mt-0.5 text-xs text-red-700">
                                Cannot find an item in the dropdown? Submit it for Admin review.
                            </p>
                        </div>

                        <div className="flex gap-2">
                            {[
                                { id: "product", label: "Request New Product" },
                                { id: "category", label: "Request New Category" },
                            ].map((opt) => (
                                <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setReqType(opt.id)}
                                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${reqType === opt.id
                                            ? "border-red-600 bg-red-600 text-white"
                                            : "border-red-200 bg-white text-red-800"
                                        }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>

                        {reqType === "category" ? (
                            <div>
                                <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                    Proposed Category Name *
                                </label>
                                <input
                                    required
                                    value={reqForm.proposedCategoryName}
                                    onChange={(e) =>
                                        setReqForm({
                                            ...reqForm,
                                            proposedCategoryName: e.target.value,
                                        })
                                    }
                                    placeholder="e.g., Organic Spices"
                                    className={inputClass}
                                />
                            </div>
                        ) : (
                            <>
                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                        Category *
                                    </label>
                                    <select
                                        required
                                        value={reqForm.categoryId}
                                        onChange={(e) =>
                                            setReqForm({ ...reqForm, categoryId: e.target.value })
                                        }
                                        className={inputClass}
                                    >
                                        <option value="">Choose an existing category...</option>
                                        {categories.map((c) => (
                                            <option key={c.category_id} value={c.category_id}>
                                                {c.category_name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                        Product Name *
                                    </label>
                                    <input
                                        required
                                        value={reqForm.productName}
                                        onChange={(e) =>
                                            setReqForm({ ...reqForm, productName: e.target.value })
                                        }
                                        placeholder="e.g., Tata Salt 1kg"
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                        Brand *
                                    </label>
                                    <input
                                        required
                                        value={reqForm.brand}
                                        onChange={(e) =>
                                            setReqForm({ ...reqForm, brand: e.target.value })
                                        }
                                        placeholder="e.g., Tata"
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-semibold text-red-900">
                                        Description & Pack Size *
                                    </label>
                                    <textarea
                                        required
                                        rows={3}
                                        value={reqForm.description}
                                        onChange={(e) =>
                                            setReqForm({ ...reqForm, description: e.target.value })
                                        }
                                        placeholder="e.g., Iodized vacuum-evaporated salt, 1kg pack"
                                        className={inputClass}
                                    />
                                </div>
                            </>
                        )}

                        <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
                        >
                            <Send className="size-4" />
                            <span>Submit Request to Admin</span>
                        </button>
                    </form>

                    <div className="space-y-3 rounded-2xl border border-red-200 bg-white p-6 md:col-span-6">
                        <h2 className="text-base font-bold text-red-950">My Submitted Requests</h2>
                        {myRequests.length === 0 ? (
                            <p className="text-xs text-red-700">
                                You haven&apos;t submitted any catalog requests yet.
                            </p>
                        ) : (
                            myRequests.map((r) => (
                                <div
                                    key={r.request_id}
                                    className="rounded-xl border border-red-200 bg-red-50/50 p-3.5 text-xs"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-red-950 uppercase">
                                            {r.request_type}:{" "}
                                            {r.request_type === "category"
                                                ? r.proposed_category_name
                                                : `${r.product_name} (${r.brand})`}
                                        </span>
                                        <span
                                            className={`rounded-full px-2 py-0.5 font-bold uppercase ${r.status === "approved"
                                                    ? "bg-red-600 text-white"
                                                    : "border border-red-300 bg-white text-red-800"
                                                }`}
                                        >
                                            {r.status}
                                        </span>
                                    </div>
                                    {r.admin_notes && (
                                        <p className="mt-1.5 text-red-700">Note: {r.admin_notes}</p>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* Stock & Price Change History Modal */}
            {auditModal.open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-red-950/50 p-4">
                    <div className="max-h-[80vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-red-200 bg-white p-6">
                        <div className="flex items-center justify-between border-b border-red-100 pb-3">
                            <h3 className="font-bold text-red-950">
                                Stock & Price History · {auditModal.productName}
                            </h3>
                            <button
                                onClick={() => setAuditModal({ open: false, productName: "", rows: [] })}
                                className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700"
                            >
                                Close
                            </button>
                        </div>
                        <div className="mt-4 space-y-2.5 text-xs">
                            {auditModal.rows.length === 0 ? (
                                <p className="text-red-700">No changes recorded yet.</p>
                            ) : (
                                auditModal.rows.map((row) => (
                                    <div
                                        key={row.history_id}
                                        className="rounded-xl border border-red-200 bg-red-50/60 p-3"
                                    >
                                        <div className="flex items-center justify-between font-semibold text-red-900">
                                            <span className="flex items-center gap-1">
                                                <CheckCircle2 className="size-3.5 text-red-600" />
                                                {row.first_name
                                                    ? `${row.first_name} ${row.last_name}`
                                                    : "Store Owner"}
                                            </span>
                                            <span>{new Date(row.recorded_at).toLocaleString()}</span>
                                        </div>
                                        <p className="mt-1.5 text-red-800">
                                            Qty: {row.changes?.old?.stock_quantity} →{" "}
                                            <strong>{row.changes?.new?.stock_quantity}</strong> ·
                                            Price: {row.changes?.old?.price} →{" "}
                                            <strong>{row.changes?.new?.price}</strong> · ICS:{" "}
                                            {row.changes?.old?.inventory_confidence_score} →{" "}
                                            <strong>{row.changes?.new?.inventory_confidence_score}</strong>
                                        </p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}