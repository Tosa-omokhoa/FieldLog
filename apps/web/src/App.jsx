import { useEffect, useState, useCallback } from "react";
import EntryForm from "./components/EntryForm";
import EntryLog from "./components/EntryLog";
import Login from "./components/Login";
import { getAllEntries, getPendingCount } from "./db";
import { startSyncListener } from "./sync";
import { supabase } from "./supabaseClient";
import "./styles.css";

export default function App() {
  // undefined means "still checking," which avoids a flash of the login
  // screen while Supabase reads the cached session from localStorage.
  const [session, setSession] = useState(undefined);
  const [tab, setTab] = useState("form");
  const [entries, setEntries] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [online, setOnline] = useState(navigator.onLine);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const refresh = useCallback(async () => {
    setEntries(await getAllEntries());
    setPendingCount(await getPendingCount());
  }, []);

  useEffect(() => {
    if (!session) return;
    refresh();
    const stop = startSyncListener(refresh);
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      stop();
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, [session, refresh]);

  if (session === undefined) return null;
  if (!session) return <Login />;

  return (
    <div className="app">
      <header className="app-header">
        <h1>FieldLog</h1>
        <div className="status-bar">
          <span className={`dot ${online ? "online" : "offline"}`} />
          {online ? "Online" : "Offline"}
          {pendingCount > 0 && <span className="pending-count">{pendingCount} pending</span>}
          <button className="sign-out" onClick={() => supabase.auth.signOut()}>
            Sign out
          </button>
        </div>
      </header>

      <nav className="tabs">
        <button className={tab === "form" ? "active" : ""} onClick={() => setTab("form")}>
          New entry
        </button>
        <button className={tab === "log" ? "active" : ""} onClick={() => setTab("log")}>
          All entries
        </button>
      </nav>

      <main>
        {tab === "form" ? (
          <EntryForm onSaved={() => { refresh(); setTab("log"); }} />
        ) : (
          <EntryLog entries={entries} />
        )}
      </main>
    </div>
  );
}
