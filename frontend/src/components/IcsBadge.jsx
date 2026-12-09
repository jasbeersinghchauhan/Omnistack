import { ShieldCheck } from "lucide-react";

export default function IcsBadge({ score, freshnessPct, sellerConfidence, compact = false }) {
    const numericScore = Number(score ?? 0);

    let tierLabel = "Aging Stock";
    let badgeClasses = "border-dashed border-red-300 bg-white text-red-700";

    if (numericScore >= 70) {
        tierLabel = "High Confidence";
        badgeClasses = "border-red-700 bg-red-600 text-white";
    } else if (numericScore >= 45) {
        tierLabel = "Moderate Confidence";
        badgeClasses = "border-red-300 bg-red-100 text-red-900";
    }

    if (compact) {
        return (
            <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${badgeClasses}`}
            >
                <ShieldCheck className="size-3.5" />
                ICS {numericScore}%
            </span>
        );
    }

    return (
        <div className="rounded-xl border border-red-200 bg-red-50/70 p-3">
            <div className="flex items-center justify-between gap-2">
                <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${badgeClasses}`}
                >
                    <ShieldCheck className="size-3.5" />
                    ICS {numericScore}% · {tierLabel}
                </span>
                {freshnessPct !== undefined && (
                    <span className="text-xs font-medium text-red-700">
                        Freshness {Number(freshnessPct).toFixed(0)}%
                    </span>
                )}
            </div>

            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-red-200">
                <div
                    className="h-full rounded-full bg-red-600 transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, numericScore))}%` }}
                />
            </div>

            {sellerConfidence !== undefined && (
                <p className="mt-1.5 text-[11px] text-red-700">
                    Seller Reliability: {Number(sellerConfidence).toFixed(0)}%
                </p>
            )}
        </div>
    );
}