import { useEffect, useState } from "react";
import {
    Search,
    MapPin,
    Crosshair,
    Store,
    Clock,
    SlidersHorizontal,
    Loader2,
    PackageSearch,
} from "lucide-react";
import { catalogApi, discoveryApi } from "../api/omnistock.api";
import { getErrorMessage } from "../api/auth.api";
import IcsBadge from "../components/IcsBadge";
import StoreDetailModal from "../components/StoreDetailModal";

const DEMO_LOCATIONS = [
    { label: "All Locations", lat: null, lng: null },
    { label: "GEHU Dehradun", lat: 30.2686, lng: 77.9947 },
    { label: "Clock Tower, Dehradun", lat: 30.3256, lng: 78.0437 },
];

export default function DiscoverPage() {
    const [categories, setCategories] = useState([]);
    const [qInput, setQInput] = useState("");
    const [appliedQuery, setAppliedQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("");
    const [coords, setCoords] = useState({ lat: null, lng: null, label: "All Locations" });
    const [radiusKm, setRadiusKm] = useState(10);
    const [sortBy, setSortBy] = useState("ics");
    const [includeClosed, setIncludeClosed] = useState(false);

    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [activeStoreId, setActiveStoreId] = useState(null);

    useEffect(() => {
        catalogApi.getCategories().then(setCategories).catch(() => { });
    }, []);

    useEffect(() => {
        let active = true;

        const params = {
            q: appliedQuery.trim() || undefined,
            categoryId: selectedCategory || undefined,
            radiusKm,
            sortBy,
            includeClosed: includeClosed ? "true" : "false",
        };
        if (coords.lat !== null && coords.lng !== null) {
            params.lat = coords.lat;
            params.lng = coords.lng;
        }

        discoveryApi
            .search(params)
            .then((data) => {
                if (!active) return;
                setResults(data.results || []);
                setError("");
            })
            .catch((err) => {
                if (active) setError(getErrorMessage(err));
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [appliedQuery, selectedCategory, coords, radiusKm, sortBy, includeClosed]);

    const handleUseGps = () => {
        if (!navigator.geolocation) {
            setError("Geolocation is not supported by this browser.");
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setLoading(true);
                setCoords({
                    lat: Number(pos.coords.latitude.toFixed(6)),
                    lng: Number(pos.coords.longitude.toFixed(6)),
                    label: "Current GPS",
                });
            },
            () => {
                setError("Location permission denied. Choose a preset location instead.");
            }
        );
    };

    return (
        <main className="mx-auto max-w-6xl px-4 py-8 text-red-950">
            <section className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm shadow-red-950/5">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div>
                        <span className="inline-block rounded-full border border-red-200 bg-red-50 px-3 py-0.5 text-xs font-semibold text-red-700">
                            Hyperlocal Store Discovery · Live Stock & Confidence Ranking
                        </span>
                        <h1 className="mt-2 text-2xl font-bold tracking-tight text-red-950">
                            Find verified local stock before you step out
                        </h1>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={handleUseGps}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
                        >
                            <Crosshair className="size-3.5" />
                            <span>Use My GPS</span>
                        </button>
                        {DEMO_LOCATIONS.map((loc) => {
                            const active = coords.label === loc.label;
                            return (
                                <button
                                    key={loc.label}
                                    type="button"
                                    onClick={() => {
                                        setLoading(true);
                                        setCoords(loc);
                                    }}
                                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition ${active
                                            ? "border-red-600 bg-red-600 text-white"
                                            : "border-red-200 bg-white text-red-800 hover:bg-red-50"
                                        }`}
                                >
                                    {loc.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        setLoading(true);
                        setAppliedQuery(qInput);
                    }}
                    className="mt-5 grid gap-3 md:grid-cols-12"
                >
                    <div className="relative md:col-span-6">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-red-400" />
                        <input
                            type="text"
                            value={qInput}
                            onChange={(e) => setQInput(e.target.value)}
                            placeholder="Search product, brand, or category (e.g., Milk, Notebook, Tomato)..."
                            className="w-full rounded-xl border border-red-200 bg-white py-2.5 pr-3 pl-10 text-sm text-red-950 placeholder-red-300 outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/15"
                        />
                    </div>

                    <div className="md:col-span-2">
                        <select
                            value={radiusKm}
                            onChange={(e) => {
                                setLoading(true);
                                setRadiusKm(Number(e.target.value));
                            }}
                            disabled={coords.lat === null}
                            className="w-full rounded-xl border border-red-200 bg-white px-3 py-2.5 text-sm text-red-950 outline-none focus:border-red-600 disabled:bg-red-50 disabled:text-red-400"
                        >
                            <option value={2}>Within 2 km</option>
                            <option value={5}>Within 5 km</option>
                            <option value={10}>Within 10 km</option>
                            <option value={25}>Within 25 km</option>
                        </select>
                    </div>

                    <div className="md:col-span-2">
                        <select
                            value={sortBy}
                            onChange={(e) => {
                                setLoading(true);
                                setSortBy(e.target.value);
                            }}
                            className="w-full rounded-xl border border-red-200 bg-white px-3 py-2.5 text-sm text-red-950 outline-none focus:border-red-600"
                        >
                            <option value="ics">Sort: Highest Confidence</option>
                            <option value="distance" disabled={coords.lat === null}>
                                Sort: Nearest Store
                            </option>
                            <option value="price_asc">Sort: Lowest Price</option>
                        </select>
                    </div>

                    <button
                        type="submit"
                        className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 md:col-span-2"
                    >
                        Search Stock
                    </button>
                </form>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-red-100 pt-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <SlidersHorizontal className="mr-1 size-3.5 text-red-600" />
                        <button
                            type="button"
                            onClick={() => {
                                setLoading(true);
                                setSelectedCategory("");
                            }}
                            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${selectedCategory === ""
                                    ? "border-red-600 bg-red-600 text-white"
                                    : "border-red-200 bg-white text-red-800 hover:bg-red-50"
                                }`}
                        >
                            All Categories
                        </button>
                        {categories.map((cat) => (
                            <button
                                key={cat.category_id}
                                type="button"
                                onClick={() => {
                                    setLoading(true);
                                    setSelectedCategory(cat.category_id);
                                }}
                                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${selectedCategory === cat.category_id
                                        ? "border-red-600 bg-red-600 text-white"
                                        : "border-red-200 bg-white text-red-800 hover:bg-red-50"
                                    }`}
                            >
                                {cat.category_name}
                            </button>
                        ))}
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-red-800">
                        <input
                            type="checkbox"
                            checked={includeClosed}
                            onChange={(e) => {
                                setLoading(true);
                                setIncludeClosed(e.target.checked);
                            }}
                            className="size-4 accent-red-600"
                        />
                        <span>Include currently closed stores</span>
                    </label>
                </div>
            </section>

            {error && (
                <div className="mt-5 rounded-xl border border-red-700 bg-red-600 px-4 py-3 text-sm text-white">
                    {error}
                </div>
            )}

            <div className="mt-6 mb-3 flex items-center justify-between text-xs font-medium text-red-800">
                <span>
                    Showing <strong>{results.length}</strong> verified in-stock listings (out-of-stock or low-confidence items below 25% are hidden)
                </span>
                {coords.lat !== null && (
                    <span>
                        Area: {coords.label}
                    </span>
                )}
            </div>

            {loading ? (
                <div className="flex justify-center py-16">
                    <Loader2 className="size-8 animate-spin text-red-600" />
                </div>
            ) : results.length === 0 ? (
                <div className="rounded-2xl border border-red-200 bg-white p-12 text-center">
                    <PackageSearch className="mx-auto size-10 text-red-400" />
                    <h2 className="mt-3 text-lg font-bold text-red-950">No matching local stock found</h2>
                    <p className="mt-1 text-sm text-red-700">
                        Try expanding your search distance, selecting All Categories, or adding stock from Open a Store / Seller Hub.
                    </p>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {results.map((item) => (
                        <article
                            key={item.seller_product_id}
                            className="flex flex-col justify-between rounded-2xl border border-red-200 bg-white p-5 shadow-sm shadow-red-950/5 transition hover:border-red-400"
                        >
                            <div>
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <span className="rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                                            {item.category_name}
                                        </span>
                                        <h2 className="mt-2 text-lg font-bold text-red-950">
                                            {item.product_name}
                                        </h2>
                                        <p className="text-xs font-medium text-red-600">{item.brand}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-lg font-extrabold text-red-950">
                                            {item.currency_code} {Number(item.price).toFixed(2)}
                                        </p>
                                        <p className="text-xs font-semibold text-red-700">
                                            {item.stock_quantity} in stock
                                        </p>
                                    </div>
                                </div>

                                <p className="mt-2 line-clamp-2 text-xs text-red-800">{item.description}</p>

                                <div className="mt-4">
                                    <IcsBadge
                                        score={item.effective_ics}
                                        freshnessPct={item.freshness_pct}
                                        sellerConfidence={item.seller_confidence}
                                    />
                                </div>
                            </div>

                            <div className="mt-4 border-t border-red-100 pt-3.5">
                                <div className="flex items-center justify-between text-xs">
                                    <button
                                        type="button"
                                        onClick={() => setActiveStoreId(item.seller_id)}
                                        className="flex items-center gap-1.5 font-bold text-red-900 hover:text-red-600"
                                    >
                                        <Store className="size-3.5 text-red-600" />
                                        <span>{item.store_name}</span>
                                    </button>
                                    <span
                                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${item.is_open
                                                ? "bg-red-600 text-white"
                                                : "border border-red-200 bg-red-50 text-red-700"
                                            }`}
                                    >
                                        {item.is_open ? "Open" : "Closed"}
                                    </span>
                                </div>

                                <div className="mt-1.5 flex items-center justify-between text-[11px] text-red-700">
                                    <span className="flex items-center gap-1">
                                        <MapPin className="size-3 text-red-600" />
                                        {item.distance_km !== null
                                            ? `${item.distance_km} km away`
                                            : `DIGIPIN ${item.digipin}`}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Clock className="size-3 text-red-600" />
                                        Verified {item.age_hours}h ago
                                    </span>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            <StoreDetailModal
                sellerId={activeStoreId}
                coords={coords}
                onClose={() => setActiveStoreId(null)}
            />
        </main>
    );
}