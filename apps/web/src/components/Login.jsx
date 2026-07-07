import { useState } from "react";
import { supabase } from "../supabaseClient";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState("signin");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);

    const action = mode === "signin"
      ? supabase.auth.signInWithPassword({ email, password })
      : supabase.auth.signUp({ email, password });

    const { error: authError } = await action;
    setBusy(false);
    if (authError) setError(authError.message);
  }

  return (
    <div className="login">
      <h1>FieldLog</h1>
      <p className="login-sub">Sign in to start collecting field data.</p>
      <form onSubmit={handleSubmit}>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </label>
        <button type="submit" className="submit" disabled={busy}>
          {busy ? "Please wait." : mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>
      {error && <p className="login-error">{error}</p>}
      <button
        type="button"
        className="login-toggle"
        onClick={() => {
          setMode(mode === "signin" ? "signup" : "signin");
          setError("");
        }}
      >
        {mode === "signin" ? "Need an account. Sign up" : "Already have an account. Sign in"}
      </button>
    </div>
  );
}
