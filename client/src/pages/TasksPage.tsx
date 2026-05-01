import { type FormEvent, useEffect, useState } from "react";
import { createTask, getProjectById, getTasks, updateTask } from "../lib/api";
import type { Task } from "../lib/api";
import { getActiveProjectId } from "../lib/storage";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const TasksPage = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high">(
    "medium"
  );
  const [assignee, setAssignee] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [members, setMembers] = useState<
    Array<{ id: string; name: string; email: string }>
  >([]);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const activeProjectId = getActiveProjectId();
  const { user } = useAuth();

  const loadTasks = async () => {
    if (!activeProjectId) return;
    setIsLoading(true);
    try {
      const data = await getTasks(activeProjectId);
      setTasks(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tasks");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadTasks();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProjectId]);

  useEffect(() => {
    const loadProjectMembers = async () => {
      if (!activeProjectId) {
        setMembers([]);
        setIsAdmin(false);
        return;
      }
      try {
        const detail = await getProjectById(activeProjectId);
        const projectMembers =
          detail.members?.map((member) => {
            if (typeof member.user === "string") {
              return { id: member.user, name: "Member", email: "" };
            }
            return {
              id: member.user._id,
              name: member.user.name,
              email: member.user.email,
            };
          }) ?? [];
        setMembers(projectMembers);
        const role = detail.members?.find((member) => {
          if (typeof member.user === "string") {
            return member.user === user?.id;
          }
          return member.user._id === user?.id;
        })?.role;
        setIsAdmin(role === "admin");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load project");
      }
    };

    loadProjectMembers();
  }, [activeProjectId, user?.id]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    if (!activeProjectId || !isAdmin) return;
    setMessage(null);
    try {
      const normalizedDueDate = dueDate ? `${dueDate}T00:00:00.000Z` : undefined;
      const task = await createTask({
        projectId: activeProjectId,
        title,
        description,
        dueDate: normalizedDueDate,
        priority,
        assignee: assignee || undefined,
      });
      setTasks((prev) => [task, ...prev]);
      setTitle("");
      setDescription("");
      setDueDate("");
      setPriority("medium");
      setAssignee("");
      setMessage("Task created successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task");
    }
  };

  const handleStatusChange = async (taskId: string, status: Task["status"]) => {
    try {
      const updated = await updateTask(taskId, { status });
      setTasks((prev) => prev.map((task) => (task._id === taskId ? updated : task)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update task");
    }
  };

  if (!activeProjectId) {
    return (
      <div className="panel empty-state">
        <h2>Select a project to manage tasks</h2>
        <p className="muted">
          Tasks are scoped to a project. Select a project first.
        </p>
        <Link className="button" to="/projects">
          Go to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="grid">
      <div className="panel">
        <div className="panel-header">
          <h2>Tasks</h2>
          <span className="panel-muted">Project backlog</span>
        </div>
        {isLoading ? (
          <p>Loading tasks...</p>
        ) : tasks.length ? (
          <ul className="task-list">
            {tasks.map((task) => (
              <li key={task._id} className="task-item">
                <div>
                  <p className="task-title">{task.title}</p>
                  <p className="task-meta">
                    {task.description ?? "No description"}
                  </p>
                  <p className="task-meta">
                    {task.assignee && typeof task.assignee !== "string"
                      ? `Assignee: ${task.assignee.name}`
                      : "Assignee: Unassigned"}
                  </p>
                </div>
                <div className="task-tags">
                  <select
                    className="pill outline"
                    value={task.status}
                    onChange={(event) =>
                      handleStatusChange(
                        task._id,
                        event.target.value as Task["status"]
                      )
                    }
                  >
                    <option value="todo">To do</option>
                    <option value="in_progress">In progress</option>
                    <option value="done">Done</option>
                  </select>
                  <span className={`pill ${task.priority}`}>
                    {task.priority}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No tasks yet. Create one on the right.</p>
        )}
        {error ? <p className="form-error">{error}</p> : null}
        {message ? <p className="form-success">{message}</p> : null}
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2>Create task</h2>
          <span className="panel-muted">Set expectations</span>
        </div>
        <form className="form" onSubmit={handleCreate}>
          <label className="field">
            Title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Design kickoff meeting"
              minLength={2}
              required
              disabled={!isAdmin}
            />
          </label>
          <label className="field">
            Description
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What needs to happen?"
              rows={3}
              disabled={!isAdmin}
            />
          </label>
          <label className="field">
            Due date
            <input
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              disabled={!isAdmin}
            />
          </label>
          <label className="field">
            Priority
            <select
              value={priority}
              onChange={(event) =>
                setPriority(event.target.value as "low" | "medium" | "high")
              }
              disabled={!isAdmin}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label className="field">
            Assignee
            <select
              value={assignee}
              onChange={(event) => setAssignee(event.target.value)}
              disabled={!isAdmin}
            >
              <option value="">Unassigned</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} {member.email ? `(${member.email})` : ""}
                </option>
              ))}
            </select>
          </label>
          <button className="button full" type="submit" disabled={!isAdmin}>
            Create task
          </button>
          {!isAdmin ? (
            <p className="muted">Only admins can create tasks.</p>
          ) : null}
        </form>
      </div>
    </div>
  );
};

export default TasksPage;
