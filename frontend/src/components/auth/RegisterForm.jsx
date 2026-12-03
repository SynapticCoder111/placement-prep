import { useState } from "react";
import { Mail, UserRound } from "lucide-react";
import api, { getErrorMessage } from "../../api";
import { Alert, Field, PasswordField, SubmitButton } from "./FormControls";

export default function RegisterForm({ onSuccess }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api.post("/auth/register", {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });

      window.alert("Registration Successful");
      onSuccess(form.email.trim());
    } catch (err) {
      setError(getErrorMessage(err, "Registration failed. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert>{error}</Alert>}

      <Field
        id="register-name"
        label="Name"
        type="text"
        autoComplete="name"
        placeholder="Ada Lovelace"
        icon={UserRound}
        value={form.name}
        onChange={(event) => setForm({ ...form, name: event.target.value })}
        required
      />

      <Field
        id="register-email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        icon={Mail}
        value={form.email}
        onChange={(event) => setForm({ ...form, email: event.target.value })}
        required
      />

      <PasswordField
        id="register-password"
        label="Password"
        autoComplete="new-password"
        placeholder="At least 8 characters"
        value={form.password}
        onChange={(event) => setForm({ ...form, password: event.target.value })}
        minLength={8}
        required
      />

      <SubmitButton loading={loading} loadingText="Creating account...">
        Create account
      </SubmitButton>
    </form>
  );
}
