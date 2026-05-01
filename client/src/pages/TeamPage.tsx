import { useEffect, useState } from "react";
import { getDashboardSummary } from "../lib/api";
import type { DashboardSummary } from "../lib/api";
import { getActiveProjectId } from "../lib/storage";
import { Link } from "react-router-dom";

const TeamPage = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const activeProjectId = getActiveProjectId();

  useEffect(() => {
    const load = async () => {
      if (!activeProjectId) return;
      try {
        const data = await getDashboardSummary(activeProjectId);
        setSummary(data);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load team");
      }
    };

    load();
  }, [activeProjectId]);

  if (!activeProjectId) {
    return (
      <div className="panel empty-state">
        <h2>Select a project to view team load</h2>
        <p className="muted">
          Team analytics depend on a project context.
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
    return <div className="panel">Loading team insights...</div>;
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Team load</h2>
        <span className="panel-muted">Project workload</span>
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
        <p className="muted">No assigned tasks yet. Assign tasks to see load.</p>
      )}
    </div>
  );
};

export default TeamPage;
