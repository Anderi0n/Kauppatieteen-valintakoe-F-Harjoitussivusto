"use client";

import { useState } from "react";
import Link from "next/link";
import { X, Loader2, LogIn, UserPlus } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

interface AuthModalProps {
  onClose: () => void;
}

export function AuthModal({ onClose }: AuthModalProps) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    const err = mode === "login"
      ? await signIn(email, password)
      : await signUp(email, password);

    setLoading(false);

    if (err) {
      setError(err);
    } else if (mode === "signup") {
      setSuccess("Tarkista sähköpostisi vahvistuslinkin varalta.");
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm">
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm px-4 z-[101]">
      <div className="bg-[#1e1b14] border border-[#3a3228] rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#3a3228]">
          <h2 className="font-semibold text-[#e8dcc4]">
            {mode === "login" ? "Kirjaudu sisään" : "Luo tili"}
          </h2>
          <button onClick={onClose} className="text-[#9a8a6a] hover:text-[#e8dcc4] transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={submit} className="px-6 py-5 space-y-4">
          <div className="space-y-1">
            <label className="text-xs text-[#9a8a6a] font-medium">Sähköposti</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="sinä@esimerkki.fi"
              className="w-full bg-[#15130f] border border-[#3a3228] rounded-xl px-3 py-2.5 text-sm text-[#e8dcc4] placeholder-[#9a8a6a] focus:outline-none focus:border-[#d4a853] transition-colors"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#9a8a6a] font-medium">Salasana</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="••••••••"
              className="w-full bg-[#15130f] border border-[#3a3228] rounded-xl px-3 py-2.5 text-sm text-[#e8dcc4] placeholder-[#9a8a6a] focus:outline-none focus:border-[#d4a853] transition-colors"
            />
          </div>

          {error && (
            <p className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">{error}</p>
          )}
          {success && (
            <p className="text-xs text-green-400 bg-green-400/10 border border-green-400/20 rounded-lg px-3 py-2">{success}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-[#d4a853] hover:bg-[#e8c87a] disabled:opacity-50 text-[#15130f] font-semibold rounded-xl py-2.5 text-sm transition-all"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin" />
            ) : mode === "login" ? (
              <><LogIn size={16} /> Kirjaudu</>
            ) : (
              <><UserPlus size={16} /> Luo tili</>
            )}
          </button>
        </form>

        {/* Footer */}
        <div className="px-6 pb-5 text-center space-y-2">
          <button
            onClick={() => { setMode(m => m === "login" ? "signup" : "login"); setError(null); setSuccess(null); }}
            className="text-xs text-[#9a8a6a] hover:text-[#d4a853] transition-colors"
          >
            {mode === "login" ? "Ei tiliä? Luo tili →" : "Onko sinulla jo tili? Kirjaudu →"}
          </button>
          <p className="text-[11px] text-[#9a8a6a]/80 leading-snug">
            Käyttämällä tiliä hyväksyt{" "}
            <Link
              href="/tietosuoja"
              onClick={onClose}
              className="text-[#d4a853] hover:underline"
            >
              tietosuojaselosteen ja käyttöehdot
            </Link>
            .
          </p>
        </div>
      </div>
      </div>
    </div>
  );
}
