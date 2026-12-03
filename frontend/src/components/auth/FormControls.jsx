import { useState } from "react";

/** Text input with a label. */
export function Field({ id, label, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input id={id} className="input" {...props} />
    </div>
  );
}

/** Password input with a plain-text show/hide toggle. */
export function PasswordField({ id, label, value, onChange, ...props }) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={onChange}
          className="input pr-16"
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 px-3 text-xs font-semibold text-muted transition-colors hover:text-app focus:outline-none focus-visible:text-app"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}

/** Primary submit button with a loading state. */
export function SubmitButton({ loading, loadingText, children }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="btn btn-primary w-full"
    >
      {loading ? loadingText : children}
    </button>
  );
}

/** Inline error message used by the auth forms. */
export function Alert({ children }) {
  return (
    <p role="alert" className="text-sm text-danger">
      {children}
    </p>
  );
}
