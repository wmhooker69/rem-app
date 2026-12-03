"use client";

import { useTransition } from "react";
import Link from "next/link";
import type { Task } from "@/lib/agent-data";
import type { TaskKind } from "@/lib/types";
import { formatDay } from "@/lib/format";
import { isoDay } from "@/lib/dates";
import { setTaskDone } from "./actions";
import styles from "./agent.module.css";

const KIND_LABEL: Record<TaskKind, string> = {
  new_client: "New client",
  criteria_updated: "Search changed",
  showing_request: "Showing",
  pushes_paused: "Paused",
  client_note: "Client note",
  home_added: "Home added",
};

export function TaskList({ open, recentlyDone }: { open: Task[]; recentlyDone: Task[] }) {
  const today = isoDay();
  return (
    <>
      {open.length === 0 ? (
        <p className="muted">You&apos;re all caught up.</p>
      ) : (
        <ul className={styles.tasks}>
          {open.map((t) => (
            <TaskItem key={t.id} task={t} overdue={t.due_on < today} dueToday={t.due_on === today} />
          ))}
        </ul>
      )}
      {recentlyDone.length > 0 && (
        <details className={styles.done}>
          <summary className="small">Recently completed ({recentlyDone.length})</summary>
          <ul className={styles.tasks}>
            {recentlyDone.map((t) => (
              <TaskItem key={t.id} task={t} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

function TaskItem({ task, overdue, dueToday }: { task: Task; overdue?: boolean; dueToday?: boolean }) {
  const [pending, startTransition] = useTransition();
  const id = `task-${task.id}`;
  return (
    <li className={`${styles.task} ${task.done ? styles.taskDone : ""}`} aria-busy={pending}>
      <input
        id={id}
        type="checkbox"
        checked={task.done}
        disabled={pending}
        onChange={(e) => startTransition(() => setTaskDone(task.id, e.target.checked))}
      />
      <label htmlFor={id}>
        <span className={styles.kind}>{KIND_LABEL[task.kind]}</span> {task.title}
        {task.client && (
          <span className="small muted">
            {" "}· <Link href={`/folder/${task.client_id}`}>Open folder</Link>
            {" "}· <a href={`mailto:${task.client.email}`}>{task.client.email}</a>
            {task.client.phone && <> · <a href={`tel:${task.client.phone}`}>{task.client.phone}</a></>}
          </span>
        )}
      </label>
      <span className={overdue ? styles.overdue : dueToday ? styles.today : "small muted"}>
        {overdue ? "Overdue · " : dueToday ? "Today · " : "Due "}
        {formatDay(task.due_on)}
      </span>
    </li>
  );
}
