import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-[#3a3228]/70 bg-[#15130f] pb-24 md:pb-6">
      <div className="max-w-7xl mx-auto px-4 md:pr-44 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#9a8a6a]">
        <p className="text-center sm:text-left">
          Epävirallinen harjoitusalusta · Ei sidoksissa Aalto-yliopistoon
        </p>
        <div className="flex items-center gap-4">
          <Link href="/tietosuoja" className="hover:text-[#d4a853] transition-colors">
            Tietosuoja &amp; Käyttöehdot
          </Link>
          <a
            href="https://github.com/Anderi0n/Kauppatieteen-valintakoe-F-Harjoitussivusto"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#d4a853] transition-colors"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
