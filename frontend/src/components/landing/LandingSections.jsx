import { useState } from "react";

const TOOL_CARDS = [
  {
    id: "upload",
    title: "Upload PDF Resume",
    summary: "Verify %PDF- magic bytes and extract skills using pdf-parse + LLM fallback.",
    keywords: "upload resume pdf parse extraction",
    detail: "Uploads validate real %PDF- magic bytes, extract skills, predicted roles, and summaries, and delete temp files after parsing.",
    badgeBg: "bg-[#37bb40] text-white",
    glyph: "↑",
  },
  {
    id: "gap",
    title: "Skill Gap Analysis",
    summary: "Compare current skills against target job-role requirements accurately.",
    keywords: "gap analysis missing skills deterministic backend frontend",
    detail: "Normal JavaScript computes missing skills first; Groq LLM only adds severity and reason, and invented skills are filtered out.",
    badgeBg: "bg-rose-500 text-white",
    glyph: "◎",
  },
  {
    id: "roadmap",
    title: "3-Month Roadmap",
    summary: "Structured month-by-month preparation plan built from your missing skills.",
    keywords: "roadmap month plan study preparation schedule",
    detail: "Generates Month 1, Month 2, and Month 3 milestones tailored to your target role with deterministic fallbacks.",
    badgeBg: "bg-amber-400 text-[#1f1f1f]",
    glyph: "◷",
  },
  {
    id: "mock",
    title: "Mock Interviews",
    summary: "Practice role-specific technical and behavioral prompts with rubric scoring.",
    keywords: "mock interview behavioral technical evaluation star",
    detail: "Evaluates your answers by structure, metrics, and role keywords—storing your last 20 scores via MongoDB $slice.",
    badgeBg: "bg-blue-500 text-white",
    glyph: "▤",
  },
  {
    id: "whisper",
    title: "Whisper Voice STT",
    summary: "Live speech-to-text powered by Groq Whisper with smart cleanup.",
    keywords: "whisper voice stt transcription groq audio cleanup",
    detail: "Uses context-conditioned Groq Whisper transcription paired with zero-hallucination openai/gpt-oss-20b formatting cleanup.",
    badgeBg: "bg-indigo-500 text-white",
    glyph: "◉",
  },
  {
    id: "roles",
    title: "Role Predictions",
    summary: "Discover best-fit engineering roles matched directly to your resume.",
    keywords: "role prediction career frontend backend devops fullstack ml",
    detail: "Predicts matching software roles straight from your parsed skills and experience summary.",
    badgeBg: "bg-[#ba7df2] text-[#160c24]",
    glyph: "◇",
  },
  {
    id: "progress",
    title: "Private Progress Hub",
    summary: "Track your last 20 interview scores safely inside your JWT account.",
    keywords: "progress dashboard mongodb jwt history scores auth",
    detail: "Secured with JWT Bearer auth, bcryptjs password hashing (12 salt rounds), and select: false on password hashes.",
    badgeBg: "bg-fuchsia-500 text-white",
    glyph: "▦",
  },
];

const INITIAL_CHECKLIST = [
  { id: "info", label: "Personal Information", done: true },
  { id: "resume", label: "Upload Resume PDF", done: true },
  { id: "role", label: "Select Target Role", done: true },
  { id: "gap", label: "Run Skill Gap Scan", done: true },
  { id: "roadmap", label: "3-Month Roadmap", done: false },
  { id: "mock", label: "Mock Voice Interview", done: false },
  { id: "summary", label: "Review Score History", done: false },
];

const ROADMAP_BY_MONTH = {
  1: {
    title: "Foundations & Core APIs",
    items: [
      "Audit missing core stack skills from your PDF scan",
      "Practice REST API routing, auth, and MongoDB queries",
      "Build consistent DSA problem-solving habits in C++",
    ],
    tip: "Explain JWT auth and Mongoose select: false clearly in one sentence.",
  },
  2: {
    title: "System Depth & Projects",
    items: [
      "Harden file validation (%PDF- magic bytes) & error handling",
      "Pair LLM features with deterministic rule-based fallbacks",
      "Document trade-offs and setup steps cleanly in README",
    ],
    tip: "Structure project walkthroughs using STAR (Situation, Task, Action, Result).",
  },
  3: {
    title: "Mock Interviews & Polish",
    items: [
      "Record timed answers with live Whisper voice transcription",
      "Review your latest 20 interview scores to target weak areas",
      "Finalize your resume PDF and verified live demo links",
    ],
    tip: "Keep behavioral answers focused and measurable under 90 seconds.",
  },
};

export default function LandingSections({ onOpenAuth }) {
  const [query, setQuery] = useState("");
  const [selectedTool, setSelectedTool] = useState(TOOL_CARDS[0]);
  const [checklist, setChecklist] = useState(INITIAL_CHECKLIST);
  const [activeMonth, setActiveMonth] = useState(1);

  const normalizedQuery = query.trim().toLowerCase();
  const doneCount = checklist.filter((item) => item.done).length;
  const readinessPct = Math.round((doneCount / checklist.length) * 100);
  const currentMonth = ROADMAP_BY_MONTH[activeMonth];

  function toggleChecklistItem(id) {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  }

  return (
    <>
      {/* SECTION 2: SPLIT FEATURE INTRO */}
      <section id="features" className="max-w-6xl mx-auto px-5 sm:px-8 py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="lp-lavender-panel rounded-[28px] p-6 sm:p-8 min-h-[360px] flex flex-col justify-between shadow-lg">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#160c24]/90 text-white text-xs font-semibold px-3.5 py-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#37bb40]" />
                  Full-Stack Placement Engine
                </span>
                <h3 className="mt-5 text-2xl sm:text-3xl font-bold tracking-tight text-[#160c24] leading-tight">
                  From Raw PDF to Interview-Ready.
                </h3>
              </div>

              <div className="mt-8 space-y-2.5">
                {[
                  "Extract skills from uploaded PDF resumes instantly",
                  "Deterministic missing skills with AI severity notes",
                  "Live mock interviews with Groq Whisper cleanup",
                ].map((line) => (
                  <div
                    key={line}
                    className="rounded-full bg-[#160c24]/85 text-white text-xs sm:text-sm px-4 py-2.5 flex items-center gap-2.5 backdrop-blur-md"
                  >
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-[#160c24] text-[10px] font-bold">
                      ✓
                    </span>
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-bold tracking-tight leading-[1.15] text-[#1f1f1f]">
              Let&rsquo;s Prepare <span className="text-[#5e5c66]">Smarter</span>
              <br />
              for Placements, <span className="text-[#5e5c66]">Together</span>
              <br />
              With AI
            </h2>
            <p className="mt-4 max-w-lg text-sm sm:text-base text-[#5e5c66] leading-relaxed">
              Move from a raw resume PDF to structured preparation with AI-enriched gap analysis, monthly roadmaps, and rule-based fallbacks that keep working even if an API key is offline.
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={() => onOpenAuth("register")}
                className="inline-flex items-center justify-center rounded-full lp-btn-plum px-7 py-2.5 text-sm font-semibold shadow-md"
              >
                Get Started
              </button>
            </div>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="lp-card-soft rounded-2xl p-5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#37bb40] text-white font-bold">
                  ✓
                </span>
                <h3 className="mt-4 text-base font-bold text-[#1f1f1f]">Smarter Gap Analysis</h3>
                <p className="mt-1.5 text-xs sm:text-sm text-[#5e5c66] leading-relaxed">
                  Missing skills are computed deterministically first, while the LLM only adds severity and reasoning.
                </p>
              </div>
              <div className="lp-card-soft rounded-2xl p-5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#37bb40] text-white font-bold">
                  ⚡
                </span>
                <h3 className="mt-4 text-base font-bold text-[#1f1f1f]">Faster Interview Prep</h3>
                <p className="mt-1.5 text-xs sm:text-sm text-[#5e5c66] leading-relaxed">
                  Generate tailored 3-month study roadmaps and practice role-specific answers with instant scoring.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: INTERACTIVE TOOL GRID */}
      <section id="tools" className="bg-[#f7f7fa] border-y border-[#e6e5ec] py-20 lg:py-24">
        <div className="max-w-6xl mx-auto px-5 sm:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-[#1f1f1f]">
              Build Strong <span className="text-[#5e5c66]">Skills.</span>
              <br />
              Land Your <span className="text-[#5e5c66]">Dream Job</span> Faster.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#5e5c66]">
              Search any module below or click a card to see how PrepPilot powers your workflow.
            </p>

            <div className="mt-7 max-w-lg mx-auto flex items-center gap-2 rounded-full bg-white border border-[#d6d4e0] px-4 py-2 shadow-sm">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Try: resume, roadmap, whisper, gap, interview..."
                className="w-full bg-transparent text-sm text-[#1f1f1f] placeholder:text-[#8c8a94] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="text-xs font-semibold text-[#5e5c66] hover:text-[#1f1f1f]"
                >
                  Clear
                </button>
              )}
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ba7df2] text-[#160c24] text-xs font-bold">
                ✦
              </span>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TOOL_CARDS.slice(0, 4).map((tool) => {
              const matches =
                !normalizedQuery ||
                tool.keywords.includes(normalizedQuery) ||
                tool.title.toLowerCase().includes(normalizedQuery);
              const isSelected = selectedTool.id === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setSelectedTool(tool)}
                  className={`lp-card-soft text-left rounded-2xl p-5 ${
                    !matches ? "opacity-35" : ""
                  } ${isSelected ? "ring-2 ring-[#ba7df2]" : ""}`}
                >
                  <span className={`inline-flex h-10 w-10 items-center justify-center rounded-full font-bold ${tool.badgeBg}`}>
                    {tool.glyph}
                  </span>
                  <h3 className="mt-4 text-sm font-bold text-[#1f1f1f]">{tool.title}</h3>
                  <p className="mt-1 text-xs text-[#5e5c66] leading-relaxed">{tool.summary}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {TOOL_CARDS.slice(4).map((tool) => {
              const matches =
                !normalizedQuery ||
                tool.keywords.includes(normalizedQuery) ||
                tool.title.toLowerCase().includes(normalizedQuery);
              const isSelected = selectedTool.id === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setSelectedTool(tool)}
                  className={`lp-card-soft text-left rounded-2xl p-5 ${
                    !matches ? "opacity-35" : ""
                  } ${isSelected ? "ring-2 ring-[#ba7df2]" : ""}`}
                >
                  <span className={`inline-flex h-10 w-10 items-center justify-center rounded-full font-bold ${tool.badgeBg}`}>
                    {tool.glyph}
                  </span>
                  <h3 className="mt-4 text-sm font-bold text-[#1f1f1f]">{tool.title}</h3>
                  <p className="mt-1 text-xs text-[#5e5c66] leading-relaxed">{tool.summary}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-6 rounded-2xl bg-white border border-[#d7b6fa] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-[#1f1f1f]">{selectedTool.title}</div>
              <p className="text-xs sm:text-sm text-[#5e5c66] mt-0.5">{selectedTool.detail}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth("register")}
              className="shrink-0 rounded-full lp-btn-purple px-5 py-2 text-xs font-semibold"
            >
              Try in App
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 4: ALTERNATING PHONE MOCKUPS */}
      <section id="workflow" className="max-w-6xl mx-auto px-5 sm:px-8 py-20 lg:py-24 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-[28px] bg-[#f7f7fa] border border-[#e6e5ec] p-7 sm:p-10 flex flex-col justify-between gap-8">
            <div>
              <h2 className="text-3xl sm:text-[2.2rem] font-bold tracking-tight leading-[1.15] text-[#1f1f1f]">
                Choose Your <span className="text-[#5e5c66]">Target Role</span>
                <br />
                for Smarter <span className="text-[#5e5c66]">Placement</span>
                <br />
                Prep
              </h2>
              <p className="mt-3 max-w-md text-sm text-[#5e5c66] leading-relaxed">
                Click any milestone inside the phone preview to update your readiness progress live.
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[#e6e5ec] p-5 shadow-sm">
              <div className="text-sm font-bold text-[#1f1f1f]">Placement Profile Checklist</div>
              <div className="text-xs text-[#5e5c66] mt-0.5">
                {doneCount} of {checklist.length} milestones completed
              </div>
              <div className="mt-4 h-2.5 w-full rounded-full bg-[#e6e5ec] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#ba7df2] transition-all duration-300"
                  style={{ width: `${readinessPct}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-[#5e5c66]">Progress:</span>
                <span className="font-bold text-[#1f1f1f]">{readinessPct}% Ready</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[28px] lp-lavender-panel px-6 pt-8 pb-0 overflow-hidden flex items-end justify-center min-h-[410px]">
            <div className="w-full max-w-[290px] rounded-t-[38px] bg-[#160e21] p-2.5 pb-0 shadow-2xl">
              <div className="rounded-t-[30px] bg-white pt-3 px-4 pb-6">
                <div className="mx-auto mb-3 h-4 w-20 rounded-full bg-[#160e21]" />
                <div className="text-center text-xs font-bold text-[#1f1f1f] mb-3">Career Profile</div>
                <div className="space-y-2">
                  {checklist.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleChecklistItem(item.id)}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-[11px] font-medium transition ${
                        item.done
                          ? "border-[#ba7df2] bg-[#efe2fd]/60 text-[#1f1f1f]"
                          : "border-[#e6e5ec] bg-white text-[#5e5c66]"
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      <span
                        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                          item.done
                            ? "bg-[#ba7df2] border-[#ba7df2] text-white"
                            : "border-[#d2d2d2] bg-white"
                        }`}
                      >
                        {item.done ? "✓" : ""}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-[28px] lp-lavender-panel px-6 pt-8 pb-0 overflow-hidden flex items-end justify-center min-h-[410px] order-2 lg:order-1">
            <div className="w-full max-w-[290px] rounded-t-[38px] bg-[#160e21] p-2.5 pb-0 shadow-2xl">
              <div className="rounded-t-[30px] bg-white pt-3 px-4 pb-6">
                <div className="mx-auto mb-3 h-4 w-20 rounded-full bg-[#160e21]" />
                <div className="text-center text-xs font-bold text-[#1f1f1f] mb-3">3-Month Roadmap</div>

                <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#f2f2f6] p-1 mb-3 text-[11px] font-semibold">
                  {[1, 2, 3].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setActiveMonth(m)}
                      className={`rounded-lg py-1.5 transition ${
                        activeMonth === m
                          ? "bg-white text-[#1f1f1f] shadow-sm"
                          : "text-[#5e5c66]"
                      }`}
                    >
                      Month {m}
                    </button>
                  ))}
                </div>

                <div className="rounded-xl bg-[#efe2fd]/75 border border-[#d7b6fa] p-3">
                  <div className="text-xs font-bold text-[#1f1f1f]">{currentMonth.title}</div>
                  <ul className="mt-2 space-y-1.5 text-[11px] text-[#3f3947]">
                    {currentMonth.items.map((text) => (
                      <li key={text} className="flex items-start gap-1.5">
                        <span className="text-[#8e44d8] font-bold">•</span>
                        <span>{text}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-3 rounded-xl bg-[#f7f7fa] border border-[#e6e5ec] p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wide text-[#5e5c66]">
                    Interview Tip
                  </div>
                  <p className="mt-1 text-[11px] text-[#1f1f1f] leading-relaxed">
                    {currentMonth.tip}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-[28px] bg-[#f7f7fa] border border-[#e6e5ec] p-7 sm:p-10 flex flex-col justify-between gap-8 order-1 lg:order-2">
            <div>
              <h2 className="text-3xl sm:text-[2.2rem] font-bold tracking-tight leading-[1.15] text-[#1f1f1f]">
                Practice <span className="text-[#5e5c66]">Tailored</span>
                <br />
                Interviews That <span className="text-[#5e5c66]">Impress</span>
                <br />
                in Minutes
              </h2>
              <p className="mt-3 max-w-md text-sm text-[#5e5c66] leading-relaxed">
                Switch between Month 1, Month 2, and Month 3 to see how PrepPilot turns missing skills into interview-ready practice.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="lp-card-soft rounded-2xl p-5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#37bb40] text-white font-bold">
                  ◉
                </span>
                <h3 className="mt-4 text-sm font-bold text-[#1f1f1f]">Whisper Voice + Cleanup</h3>
                <p className="mt-1.5 text-xs text-[#5e5c66] leading-relaxed">
                  Live chunked speech-to-text with context prompts and zero-hallucination formatting cleanup.
                </p>
              </div>
              <div className="lp-card-soft rounded-2xl p-5">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#37bb40] text-white font-bold">
                  ✓
                </span>
                <h3 className="mt-4 text-sm font-bold text-[#1f1f1f]">Reliable Fallbacks</h3>
                <p className="mt-1.5 text-xs text-[#5e5c66] leading-relaxed">
                  Rule-based parsing, gap scoring, roadmaps, and mock grading keep running if Groq is unavailable.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}