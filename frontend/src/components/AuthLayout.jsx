export default function AuthLayout({ title, subtitle, children }) {
    return (
        <div className="flex min-h-[calc(100vh-61px)] items-center justify-center bg-red-50 px-4 py-12 text-red-950">
            <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 shadow-xl shadow-red-950/5">
                <div className="mb-6 text-center">
                    <h1 className="text-2xl font-bold tracking-tight text-red-950">{title}</h1>
                    {subtitle && <p className="mt-1.5 text-sm text-red-700">{subtitle}</p>}
                </div>
                {children}
            </div>
        </div>
    );
}