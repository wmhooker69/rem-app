"use client";

import { useEffect, useState } from "react";

// Shape of a task from the first-server API (MongoDB documents).
type Task = {
  _id: string;
  title: string;
  description?: string;
  done: boolean;
  priority: "low" | "medium" | "high";
};

type State =
  | { status: "loading" }
  | { status: "needs-login"; message?: string }
  | { status: "error"; message: string }
  | { status: "success"; tasks: Task[] };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const TOKEN_KEY = "tasksApiToken"; // JWT from POST /login, kept in localStorage

export function TasksFromApi() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0); // bump to fetch again

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      // Deferred so state isn't set synchronously inside the effect.
      queueMicrotask(() => setState({ status: "needs-login" }));
      return;
    }

    const controller = new AbortController();

    fetch(`${API_URL}/tasks`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then(async (res) => {
        const body = await res.json().catch(() => null);
        if (res.status === 401) {
          // Missing, expired or invalid token: forget it and ask to log in.
          localStorage.removeItem(TOKEN_KEY);
          setState({ status: "needs-login", message: body?.error });
          return;
        }
        if (!res.ok) throw new Error(body?.error ?? `Server responded ${res.status}`);
        setState({ status: "success", tasks: body as Task[] });
      })
      .catch((err: Error) => {
        if (err.name === "AbortError") return; // page left before it finished
        setState({ status: "error", message: err.message });
      });

    // Cancel the request if the component unmounts first.
    return () => controller.abort();
  }, [attempt]);

  function reload() {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }

  function logOut() {
    localStorage.removeItem(TOKEN_KEY);
    setState({ status: "needs-login" });
  }

  // 1. Loading
  if (state.status === "loading") {
    return <p className="muted" aria-busy="true">Loading tasks…</p>;
  }

  // Not logged in to the tasks API (no token, or it was rejected).
  if (state.status === "needs-login") {
    return <LoginForm message={state.message} onLoggedIn={reload} />;
  }

  // 2. Error
  if (state.status === "error") {
    return (
      <div role="alert">
        <p>Couldn&apos;t load tasks ({state.message}).</p>
        <button type="button" className="btn btn-outline" onClick={reload}>
          Try again
        </button>
      </div>
    );
  }

  // 3. Data
  return (
    <>
      {state.tasks.length === 0 ? (
        <p className="muted">No tasks yet.</p>
      ) : (
        <ul>
          {state.tasks.map((task) => (
            <li key={task._id}>
              {task.done ? "✓ " : ""}
              <span style={task.done ? { textDecoration: "line-through" } : undefined}>{task.title}</span>
              <span className="small muted"> · {task.priority}</span>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="btn btn-quiet" onClick={logOut}>
        Log out of tasks
      </button>
    </>
  );
}

function LoginForm({ message, onLoggedIn }: { message?: string; onLoggedIn: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.token) {
        setError(body?.error ?? `Login failed (${res.status})`);
        return;
      }
      localStorage.setItem(TOKEN_KEY, body.token);
      onLoggedIn();
    } catch {
      setError("Couldn't reach the tasks server. Is it running?");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <p>{message ?? "Log in to the tasks server to see your tasks."}</p>
      <label>
        Email <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        Password <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" className="btn" disabled={submitting}>
        {submitting ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
