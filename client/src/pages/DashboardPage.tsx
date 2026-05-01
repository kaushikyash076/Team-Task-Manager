import { useEffect, useMemo, useState } from "react";
import { getDashboardSummary, getTasks } from "../lib/api";
import type { DashboardSummary, Task } from "../lib/api";
import { getActiveProjectId } from "../lib/storage";
import { Link } from "react-router-dom";

const DashboardPage = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState<string | null>(null);
  const activeProjectId = getActiveProjectId();

  useEffect(() => {
    const loadSummary = async () => {
      if (!activeProjectId) {
        setSummary(null);
        setTasks([]);
        return;
      }
      try {
        const [data, taskData] = await Promise.all([
          getDashboardSummary(activeProjectId),
          getTasks(activeProjectId),
        ]);
        setSummary(data);
        setTasks(taskData);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      }
    };

    loadSummary();
  }, [activeProjectId]);

  const overdueTasks = useMemo(() => {
    const now = new Date();
    return tasks
      .filter(
        (task) =>
          task.dueDate &&
          new Date(task.dueDate) < now &&
          task.status !== "done"
      )
      .sort(
        (a, b) =>
          new Date(a.dueDate ?? 0).getTime() -
          new Date(b.dueDate ?? 0).getTime()
      )
      .slice(0, 5);
  }, [tasks]);

  const total = summary?.totalTasks ?? 1;
  const statusMetrics = summary
    ? [
        { label: "To do", count: summary.byStatus.todo },
        { label: "In progress", count: summary.byStatus.in_progress },
        { label: "Done", count: summary.byStatus.done },
      ]
    : [];

  if (!activeProjectId) {
    return (
      <div className="panel empty-state">
        <h2>Select a project to continue</h2>
        <p className="muted">
          Your dashboard analytics appear once you select or create a project.
        </p>
        <Link className="button" to="/projects">
          Go to projects
        </Link>
      </div>
    );
  }

  if (error) {
    return <div className="panel error">{error}</div>;
  }

  if (!summary) {
    return <div className="panel">Loading dashboard...</div>;
  }

  return (
    <>
      <section className="stats-grid">
        <div className="stat-card">
          <p className="stat-label">Total tasks</p>
          <p className="stat-value">{summary.totalTasks}</p>
          <p className="stat-trend">Across selected project</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">In progress</p>
          <p className="stat-value">{summary.byStatus.in_progress}</p>
          <p className="stat-trend">Active tasks</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Overdue</p>
          <p className="stat-value">{summary.overdueTasks}</p>
          <p className="stat-trend">Need attention</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Completed</p>
          <p className="stat-value">{summary.byStatus.done}</p>
          <p className="stat-trend">Closed tasks</p>
        </div>
      </section>

      <section className="grid">
        <div className="panel">
          <div className="panel-header">
            <h2>Status breakdown</h2>
            <span className="panel-muted">This project</span>
          </div>
          <div className="status-grid">
            {statusMetrics.map((entry) => (
              <div key={entry.label} className="status-item">
                <p className="muted">{entry.label}</p>
                <p className="status-value">{entry.count}</p>
              </div>
            ))}
          </div>
          <div className="chart">
            {statusMetrics.map((entry) => (
              <div key={entry.label} className="chart-row">
                <span className="chart-label">{entry.label}</span>
                <div className="chart-bar">
                  <div
                    className="chart-fill"
                    style={{ width: `${Math.round((entry.count / total) * 100)}%` }}
                  />
                </div>
                <span className="chart-value">{entry.count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="panel-header">
            <h2>Team load</h2>
            <span className="panel-muted">Admin view</span>
          </div>
          {summary.tasksPerUser.length ? (
            <div className="load-list">
              {summary.tasksPerUser.map((entry) => (
                <div key={entry.userId} className="load-item">
                  <span>{entry.name}</span>
                  <span className="pill outline">{entry.count} tasks</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">
              Assign tasks to team members to see workload distribution.
            </p>
          )}
        </div>
      </section>

      <section className="grid">
        <div className="panel">
          <div className="panel-header">
            <h2>Overdue tasks</h2>
            <span className="panel-muted">Needs attention</span>
          </div>
          {overdueTasks.length ? (
            <ul className="task-list">
              {overdueTasks.map((task) => (
                <li key={task._id} className="task-item">
                  <div>
                    <p className="task-title">{task.title}</p>
                    <p className="task-meta">
                      Due {new Date(task.dueDate ?? "").toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`pill ${task.priority}`}>{task.priority}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">No overdue tasks for this project.</p>
          )}
        </div>
        <div className="panel">
          <div className="panel-header">
            <h2>Next actions</h2>
            <span className="panel-muted">Suggested focus</span>
          </div>
          <p className="muted">
            Review overdue tasks, then move critical items into progress. Keep
            assignments balanced to avoid burnout.
          </p>
        </div>
      </section>
    </>
  );
};

export default DashboardPage;
