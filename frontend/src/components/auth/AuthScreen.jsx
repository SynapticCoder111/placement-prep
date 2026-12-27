import "../../landing.css";
import LandingHero from "../landing/LandingHero";
import LandingSections from "../landing/LandingSections";
import LandingAuthSection from "../landing/LandingAuthSection";

export default function AuthScreen({
  mode,
  onModeChange,
  prefillEmail,
  onLoginSuccess,
  onRegisterSuccess,
}) {
  function handleOpenAuth(nextMode = "register") {
    onModeChange(nextMode);
    const el = document.getElementById("get-started");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div className="landing-page min-h-screen overflow-x-hidden">
      <main>
        <LandingHero onOpenAuth={handleOpenAuth} />
        <LandingSections onOpenAuth={handleOpenAuth} />
        <LandingAuthSection
          mode={mode}
          onModeChange={onModeChange}
          prefillEmail={prefillEmail}
          onLoginSuccess={onLoginSuccess}
          onRegisterSuccess={onRegisterSuccess}
        />
      </main>
    </div>
  );
}
