import { useState } from "react";
import { Mail } from "lucide-react";
import api, { getErrorMessage } from "../../api";
import { Alert, Field, PasswordField, SubmitButton } from "./FormControls";

export default function LoginForm({ initialEmail = "", onSuccess }) {
  const [form, setForm] = useState({ email: initialEmail, password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data } = await api.post("/auth/login", {
        email: form.email.trim(),
        password: form.password,
      });

      if (!data?.token) {
        throw new Error("The server did not return a token.");
      }

      window.alert("Login Successful");
      onSuccess(data.token, data.data ?? null);
    } catch (err) {
      setError(getErrorMessage(err, "Login failed. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert>{error}</Alert>}

      <Field
        id="login-email"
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
        id="login-password"
        label="Password"
        autoComplete="current-password"
        placeholder="Enter your password"
        value={form.password}
        onChange={(event) => setForm({ ...form, password: event.target.value })}
        required
      />

      <SubmitButton loading={loading} loadingText="Signing in...">
        Login
      </SubmitButton>
    </form>
  );
}
