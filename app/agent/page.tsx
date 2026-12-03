import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAgent, isConfigured } from "@/lib/auth";
import { getClientRows, getShowings, getTasks } from "@/lib/agent-data";
import { SetupNotice } from "@/components/SetupNotice";
import { TaskList } from "./TaskList";
import { ShowingTable } from "./ShowingTable";
import { ClientTable } from "./ClientTable";
import { RunBatchButton } from "./RunBatchButton";
import styles from "./agent.module.css";

export const metadata: Metadata = { title: "Clients & tasks · REM" };

export default function AgentPage() {
  return (
    <div className={`container ${styles.page}`}>
      <Suspense fallback={<p className="muted">Loading clients and tasks…</p>}>
        <AgentDashboard />
      </Suspense>
    </div>
  );
}

async function AgentDashboard() {
  if (!isConfigured()) return <SetupNotice />;
  await requireAgent();
  const [clients, tasks, showings] = await Promise.all([getClientRows(), getTasks(), getShowings()]);
  const pendingShowings = showings.filter((s) => s.status === "requested").length;

  return (
    <>
      <div className={styles.top}>
        <div>
          <h1>Clients &amp; tasks</h1>
          <p className="muted">
            {count(clients.length, "client")} · {count(tasks.open.length, "open task")} ·{" "}
            {count(pendingShowings, "showing request")} waiting
          </p>
        </div>
        <div className={styles.topActions}>
          <RunBatchButton />
          <a href="/agent/export" className="btn btn-outline" download>
            Download CSV
          </a>
        </div>
      </div>

      <section aria-labelledby="tasks">
        <h2 id="tasks">Follow-up tasks</h2>
        <TaskList open={tasks.open} recentlyDone={tasks.recentlyDone} />
      </section>

      <section aria-labelledby="showings">
        <h2 id="showings">Showing requests</h2>
        <ShowingTable showings={showings} />
      </section>

      <section aria-labelledby="clients">
        <h2 id="clients">Clients</h2>
        <ClientTable rows={clients} />
      </section>
    </>
  );
}

/** "1 client", "3 clients" */
function count(n: number, noun: string) {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}
