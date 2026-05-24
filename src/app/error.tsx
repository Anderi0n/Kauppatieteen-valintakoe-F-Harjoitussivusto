"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center p-8 max-w-md">
        <h2 className="text-xl font-serif text-[#d4a853] mb-3">Sivun lataus epäonnistui</h2>
        <p className="text-sm text-[#9a8a6a] mb-6">
          {error?.message || "Odottamaton virhe."}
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
    </div>
  );
}
