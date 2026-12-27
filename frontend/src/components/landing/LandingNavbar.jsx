import { Sparkles } from "lucide-react";

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "Tracks", href: "#tracks" },
  { label: "Workflow", href: "#workflow" },
];

export default function LandingNavbar({ onOpenAuth }) {
  return (
    <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
      <a
        href="#home"
        className="flex items-center gap-2.5 text-white no-underline"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#ba7df2] to-[#7c3aed] text-[#140921] shadow-lg shadow-purple-900/40">
          <Sparkles className="h-4 w-4" strokeWidth={2.4} />
        </span>
        <span className="text-base font-semibold tracking-tight text-white">
          Placement Prep
        </span>
      </a>

      <nav
        aria-label="Primary"
        className="hidden items-center gap-7 md:flex"
      >
        {NAV_LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="text-sm font-medium text-white/75 no-underline transition-colors hover:text-white"
          >
            {link.label}
          </a>
        ))}
        <button
          type="button"
          onClick={() => onOpenAuth("login")}
          className="text-sm font-medium text-white/75 transition-colors hover:text-white"
        >
          Sign In
        </button>
      </nav>

      <button
        type="button"
        onClick={() => onOpenAuth("register")}
        className="lp-btn-purple rounded-full px-5 py-2.5 text-sm font-semibold shadow-lg shadow-purple-950/35"
      >
        Get Started
      </button>
    </header>
  );
}
