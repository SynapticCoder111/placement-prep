import { useState } from "react";

export default function LandingHero({ onOpenAuth }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <section id="home" className="lp-hero-bg relative overflow-hidden text-white">
      {/* Subtle rolling dark-green hills accent layer matching the Dribbble hero */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44 sm:h-60 w-full opacity-90"
      >
        <defs>
          <linearGradient id="lpHill1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1b3a24" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#09150d" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id="lpHill2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#284f31" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#0b180f" stopOpacity="0.98" />
          </linearGradient>
        </defs>
        <path
          fill="url(#lpHill2)"
          d="M0,192L60,181.3C120,171,240,149,360,165.3C480,181,600,235,720,234.7C840,235,960,181,1080,160C1200,139,1320,149,1380,154.7L1440,160L1440,320L0,320Z"
        />
        <path
          fill="url(#lpHill1)"
          d="M0,256L80,234.7C160,213,320,171,480,186.7C640,203,800,277,960,272C1120,267,1280,181,1360,138.7L1440,96L1440,320L0,320Z"
        />
      </svg>

      <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-20 lg:pb-24">
        {/* Top Navbar */}
        <header className="flex items-center justify-between gap-4 pb-10 lg:pb-14">
          <a href="#home" className="flex items-center gap-2.5 shrink-0">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#ba7df2] text-[#160c24] shadow-md">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l1.9 5.8a2 2 0 001.3 1.3L21 12l-5.8 1.9a2 2 0 00-1.3 1.3L12 21l-1.9-5.8a2 2 0 00-1.3-1.3L3 12l5.8-1.9a2 2 0 001.3-1.3L12 3z" />
              </svg>
            </span>
            <span className="text-lg font-bold tracking-tight text-white">PrepPilot</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-white/75">
            <a href="#home" className="text-white transition">Home</a>
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#tools" className="hover:text-white transition">Tools</a>
            <a href="#workflow" className="hover:text-white transition">Workflow</a>
            <a href="#get-started" className="hover:text-white transition">Sign In</a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth("register")}
              className="hidden sm:inline-flex items-center justify-center rounded-full lp-btn-purple px-5 py-2 text-sm font-semibold shadow-lg"
            >
              Get Started
            </button>
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-full border border-white/20 bg-white/10 text-white"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </header>

        {/* Mobile Dropdown */}
        {menuOpen && (
          <div className="md:hidden lp-glass-frame rounded-2xl p-4 mb-8 flex flex-col gap-2 text-sm font-medium">
            <a href="#home" onClick={() => setMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-white/10">Home</a>
            <a href="#features" onClick={() => setMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-white/10">Features</a>
            <a href="#tools" onClick={() => setMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-white/10">Tools</a>
            <a href="#workflow" onClick={() => setMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-white/10">Workflow</a>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenAuth("register");
              }}
              className="mt-1 inline-flex items-center justify-center rounded-full lp-btn-purple px-5 py-2.5 text-sm font-semibold"
            >
              Get Started
            </button>
          </div>
        )}

        {/* Hero Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          <div className="lg:col-span-7">
            <h1 className="text-4xl sm:text-5xl lg:text-[3.6rem] font-bold tracking-tight leading-[1.08] text-white">
              Smart Placement Prep
              <br />
              <span className="text-white/80">Powered by</span> AI
            </h1>
            <p className="mt-5 max-w-xl text-base sm:text-lg text-white/70 leading-relaxed">
              Upload your PDF resume, uncover exact skill gaps for your target role, generate a 3-month preparation roadmap, and practice mock interviews with live Whisper voice transcription.
            </p>

            <div className="mt-7 flex flex-wrap gap-2.5">
              {["Instant Gap Scan", "3-Month Roadmap", "Whisper Voice STT"].map((label) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-white/95 backdrop-blur-md"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#37bb40]" />
                  {label}
                </span>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onOpenAuth("register")}
                className="inline-flex items-center justify-center rounded-full bg-white hover:bg-[#e8e8e8] text-[#1f1f1f] font-semibold text-sm px-7 py-3 transition shadow-lg"
              >
                Get Started
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth("login")}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 hover:bg-white/15 text-white font-semibold text-sm px-6 py-3 transition backdrop-blur-md"
              >
                Sign In
              </button>
            </div>
          </div>

          {/* Right Floating Glass Mockup */}
          <div className="lg:col-span-5">
            <div className="lp-glass-frame rounded-[28px] p-4 sm:p-5">
              <div className="relative overflow-hidden rounded-2xl lp-lavender-panel p-5 text-[#1f1f1f]">
                <div className="relative z-10 max-w-[68%]">
                  <h2 className="text-base sm:text-lg font-bold leading-snug tracking-tight">
                    Analyze Your Resume
                    <br />
                    in Minutes with AI
                  </h2>
                  <p className="mt-1.5 text-xs text-[#3b3347] leading-relaxed">
                    PDF parsing, deterministic skill gap analysis, and tailored interview prep.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenAuth("register")}
                    className="mt-4 inline-flex items-center justify-center rounded-full lp-btn-plum px-4 py-1.5 text-xs font-semibold"
                  >
                    Start for Free
                  </button>
                </div>

                {/* Tilted Mini Resume Card */}
                <div className="absolute -right-5 -bottom-4 w-32 h-36 rounded-xl bg-[#160e21] text-white p-3 -rotate-12 shadow-2xl border border-white/15 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="h-2 w-14 rounded-full bg-[#ba7df2]" />
                    <div className="h-1.5 w-20 rounded-full bg-white/35" />
                    <div className="h-1.5 w-16 rounded-full bg-white/20" />
                    <div className="h-1.5 w-full rounded-full bg-white/15 mt-2" />
                    <div className="h-1.5 w-4/5 rounded-full bg-[#37bb40]/80" />
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[9px]">
                    <span className="text-white/60">Verified</span>
                    <span className="font-bold text-[#37bb40]">PDF</span>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <div className="text-xs font-medium text-white/75 mb-2 px-1">Recent Analysis</div>
                <div className="rounded-2xl bg-white text-[#1f1f1f] p-4 flex items-center justify-between gap-3 shadow-lg">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold truncate">Resume Gap Report</div>
                    <div className="text-[11px] text-[#5e5c66] mt-0.5">Parsed with Groq + rule fallback</div>
                    <div className="mt-3 h-2 w-full rounded-full bg-[#e6e5ec] overflow-hidden">
                      <div className="h-full rounded-full bg-[#37bb40]" style={{ width: "80%" }} />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px]">
                      <span className="text-[#5e5c66]">Readiness:</span>
                      <span className="font-bold text-[#1f1f1f]">80% Ready</span>
                    </div>
                  </div>
                  <div className="shrink-0 w-14 h-18 rounded-lg border border-[#e6e5ec] bg-[#f7f7fa] p-2 flex flex-col gap-1.5">
                    <div className="h-1.5 w-8 rounded-full bg-[#1f1f1f]" />
                    <div className="h-1 w-full rounded-full bg-[#c9c7d4]" />
                    <div className="h-1 w-4/5 rounded-full bg-[#d7b6fa]" />
                    <div className="h-1 w-3/4 rounded-full bg-[#37bb40]/70" />
                  </div>
                </div>
              </div>

              <div className="mt-3.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-2 flex items-center justify-between gap-3 backdrop-blur-md">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ba7df2] text-[#160c24] text-xs font-bold">
                    ✦
                  </span>
                  <span className="text-xs sm:text-sm font-medium text-white truncate">Smart AI-Powered.</span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAuth("register")}
                  className="shrink-0 rounded-full bg-white hover:bg-[#e8e8e8] text-[#1f1f1f] text-xs font-semibold px-4 py-1.5 transition"
                >
                  Try Now
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}