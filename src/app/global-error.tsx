"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fi">
      <body className="min-h-screen bg-[#15130f] text-[#e8dcc4] flex items-center justify-center">
        <div className="text-center p-8 max-w-md">
          <h1 className="text-2xl font-serif text-[#d4a853] mb-3">Jotain meni pieleen</h1>
          <p className="text-sm text-[#9a8a6a] mb-6">
            {error?.message || "Sovelluksessa tapahtui odottamaton virhe."}
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={reset}
              className="bg-[#d4a853] text-[#15130f] font-semibold rounded-md px-4 py-2 text-sm"
            >
              Yritä uudelleen
            </button>
            <button
              onClick={() => window.location.href = "/"}
              className="border border-[#3a3228] text-[#9a8a6a] rounded-md px-4 py-2 text-sm"
            >
              Etusivulle
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
