import { useEffect, useState } from "react";
import { X, Store, MapPin, Navigation, Loader2, PackageCheck } from "lucide-react";
import { discoveryApi } from "../api/omnistock.api";
import { getErrorMessage } from "../api/auth.api";
import IcsBadge from "./IcsBadge";

export default function StoreDetailModal({ sellerId, coords, onClose }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!sellerId) return;
        let active = true;

        discoveryApi
            .getStore(sellerId, coords?.lat !== null ? { lat: coords.lat, lng: coords.lng } : {})
            .then((res) => {
                if (active) setData(res);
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
    }, [sellerId, coords]);

    if (!sellerId) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-red-950/50 p-4 backdrop-blur-xs">
            <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-red-200 bg-white p-6 shadow-2xl">
                <div className="flex items-start justify-between border-b border-red-100 pb-4">
                    <div className="flex items-center gap-2.5">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-red-600 text-white">
                            <Store className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-red-950">
                                {data?.store?.store_name || "Store Details"}
                            </h2>
                            {data?.store && (
                                <p className="text-xs text-red-700">
                                    DIGIPIN: <span className="font-mono font-semibold">{data.store.digipin}</span>
                                    {data.store.distance_km !== null && ` · ${data.store.distance_km} km away`}
                                </p>
                            )}
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {loading && (
                    <div className="flex justify-center py-12">
                        <Loader2 className="size-6 animate-spin text-red-600" />
                    </div>
                )}

                {error && (
                    <p className="mt-4 rounded-lg bg-red-600 px-3.5 py-2.5 text-sm text-white">
                        {error}
                    </p>
                )}

                {data && (
                    <div className="mt-4 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm">
                            <div className="space-y-1">
                                <p className="flex items-center gap-1.5 text-red-900">
                                    <MapPin className="size-4 text-red-600" />
                                    <span>
                                        {data.store.address_text ||
                                            `${Number(data.store.latitude).toFixed(4)}, ${Number(data.store.longitude).toFixed(4)}`}
                                    </span>
                                </p>
                                <p className="text-xs text-red-700">
                                    Store Status:{" "}
                                    <span className="font-semibold">
                                        {data.store.is_open ? "OPEN NOW" : "CURRENTLY CLOSED"}
                                    </span>{" "}
                                    · Seller Confidence: {Number(data.store.seller_confidence).toFixed(0)}%
                                </p>
                            </div>
                            <a
                                href={`https://www.openstreetmap.org/?mlat=${data.store.latitude}&mlon=${data.store.longitude}#map=17/${data.store.latitude}/${data.store.longitude}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                            >
                                <Navigation className="size-3.5" />
                                <span>Open Map</span>
                            </a>
                        </div>

                        <div>
                            <h3 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-red-950">
                                <PackageCheck className="size-4 text-red-600" />
                                <span>Eligible In-Stock Catalog ({data.inventory.length})</span>
                            </h3>

                            {data.inventory.length === 0 ? (
                                <p className="rounded-xl border border-red-200 bg-red-50/50 p-4 text-center text-sm text-red-700">
                                    No listings currently meet the ICS ≥ 25 eligibility threshold.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {data.inventory.map((item) => (
                                        <div
                                            key={item.seller_product_id}
                                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-white p-3.5"
                                        >
                                            <div>
                                                <p className="font-semibold text-red-950">
                                                    {item.product_name}{" "}
                                                    <span className="text-xs font-normal text-red-600">
                                                        ({item.brand})
                                                    </span>
                                                </p>
                                                <p className="text-xs text-red-700">
                                                    {item.category_name} · Qty: {item.stock_quantity} units
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="text-base font-bold text-red-950">
                                                    {item.currency_code} {Number(item.price).toFixed(2)}
                                                </span>
                                                <IcsBadge score={item.effective_ics} compact />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}