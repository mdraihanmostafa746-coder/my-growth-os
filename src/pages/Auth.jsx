
import { useState } from "react";
import { supabase } from "../lib/supabase";
import { Target } from "lucide-react";

export default function Auth() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const result =
        mode === "login"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({ email, password });

      if (result.error) throw result.error;

      if (mode === "signup" && !result.data.session) {
        setMessage("Account created! Check your email to confirm your account.");
      } else {
        setMessage("Authentication successful!");
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen">
      <form className="auth-card" onSubmit={handleAuth}>
        <div className="auth-logo"><Target size={30} /></div>
        <h1>My Growth OS</h1>
        <p>Build consistency. Track your growth.</p>

        <div className="auth-tabs">
          <button type="button" onClick={() => { setMode("login"); setMessage(""); }}>
            Login
          </button>
          <button type="button" onClick={() => { setMode("signup"); setMessage(""); }}>
            Sign Up
          </button>
        </div>

        <label>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          required
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 6 characters"
          minLength={6}
          required
        />

        <button className="auth-submit" disabled={loading}>
          {loading ? "Please wait..." : mode === "login" ? "Login" : "Create Account"}
        </button>

        {message && <p className="auth-message">{message}</p>}

        <small>Your progress. Your journey. Your account.</small>
      </form>
    </div>
  );
}
