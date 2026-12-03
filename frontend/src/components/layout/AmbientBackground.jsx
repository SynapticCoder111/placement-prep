/**
 * Fixed decorative gradient/grid layer rendered behind the whole app.
 */
export default function AmbientBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="absolute -left-40 -top-48 h-[38rem] w-[38rem] rounded-full bg-indigo-600/20 blur-[130px]" />
      <div className="absolute -right-40 top-1/4 h-[34rem] w-[34rem] rounded-full bg-cyan-500/10 blur-[130px]" />
      <div className="absolute -bottom-56 left-1/3 h-[36rem] w-[36rem] rounded-full bg-fuchsia-600/10 blur-[150px]" />
      <div className="app-grid absolute inset-0 opacity-70" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/40 to-transparent" />
    </div>
  );
}
