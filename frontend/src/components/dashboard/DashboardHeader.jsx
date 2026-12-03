import ThemeToggle from "../layout/ThemeToggle";

/** Sticky top bar with brand, user details, theme toggle and logout. */
export default function DashboardHeader({
  name,
  email,
  onLogout,
  theme,
  onToggleTheme,
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-app bg-app">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-tight">Placement Prep</p>
          <p className="hidden text-xs text-muted sm:block">
            Resume, skill gaps, roadmap and interview practice
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden max-w-[13rem] text-right sm:block">
            <p className="truncate text-sm font-semibold leading-tight">
              {name}
            </p>
            <p className="truncate text-xs text-muted">
              {email || "Signed in"}
            </p>
          </div>

          <ThemeToggle theme={theme} onToggle={onToggleTheme} />

          <button
            type="button"
            onClick={onLogout}
            className="btn btn-secondary btn-sm"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
