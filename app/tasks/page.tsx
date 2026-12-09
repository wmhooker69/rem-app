import type { Metadata } from "next";
import { TasksFromApi } from "./TasksFromApi";

export const metadata: Metadata = { title: "Tasks · REM" };

export default function TasksPage() {
  return (
    <section className="card">
      <h1>Tasks</h1>
      <TasksFromApi />
    </section>
  );
}
