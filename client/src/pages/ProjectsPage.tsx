import { type FormEvent, useEffect, useState } from "react";
import {
  addProjectMember,
  createProject,
  getProjectById,
  getProjects,
} from "../lib/api";
import type { Project } from "../lib/api";
import {
  getActiveProjectId,
  setActiveProjectId,
} from "../lib/storage";
import { useAuth } from "../context/AuthContext";

const ProjectsPage = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState<"admin" | "member">("member");
  const [selectedProject, setSelectedProject] = useState<string | null>(
    getActiveProjectId()
  );
  const [selectedProjectDetail, setSelectedProjectDetail] = useState<Project | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { user } = useAuth();

  const loadProjects = async () => {
    setIsLoading(true);
    try {
      const data = await getProjects();
      setProjects(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load projects");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    const loadSelected = async () => {
      if (!selectedProject) {
        setSelectedProjectDetail(null);
        setIsAdmin(false);
        return;
      }
      try {
        const detail = await getProjectById(selectedProject);
        setSelectedProjectDetail(detail);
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

    loadSelected();
  }, [selectedProject, user?.id]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setMessage(null);
    try {
      const project = await createProject({ name, description });
      setProjects((prev) => [project, ...prev]);
      setName("");
      setDescription("");
      setSelectedProject(project._id);
      setActiveProjectId(project._id);
      setSelectedProjectDetail(project);
      setIsAdmin(true);
      setMessage("Project created and set as active.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
    }
  };

  const handleSelect = (projectId: string) => {
    setSelectedProject(projectId);
    setActiveProjectId(projectId);
    setMessage("Active project updated.");
  };

  const handleAddMember = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedProject) return;
    try {
      await addProjectMember(selectedProject, {
        email: memberEmail,
        role: memberRole,
      });
      setMemberEmail("");
      const detail = await getProjectById(selectedProject);
      setSelectedProjectDetail(detail);
      setMessage("Member added successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add member");
    }
  };

  return (
    <div className="grid">
      <div className="panel">
        <div className="panel-header">
          <h2>Projects</h2>
          <span className="panel-muted">
            {selectedProject ? "Active project selected" : "No active project"}
          </span>
        </div>
        {isLoading ? (
          <p>Loading projects...</p>
        ) : projects.length ? (
          <div className="project-list">
            {projects.map((project) => (
              <button
                key={project._id}
                className={`project-card project-button ${
                  selectedProject === project._id ? "active" : ""
                }`}
                type="button"
                onClick={() => handleSelect(project._id)}
              >
                <div>
                  <p className="project-title">{project.name}</p>
                  <p className="project-meta">
                    {project.description ?? "No description yet"}
                  </p>
                </div>
                <p className="project-meta">
                  Members: {project.members?.length ?? 1}
                </p>
              </button>
            ))}
          </div>
        ) : (
          <p className="muted">No projects yet. Create one below.</p>
        )}
        {error ? <p className="form-error">{error}</p> : null}
        {message ? <p className="form-success">{message}</p> : null}
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2>Create project</h2>
          <span className="panel-muted">Start something new</span>
        </div>
        <form className="form" onSubmit={handleCreate}>
          <label className="field">
            Project name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Launch website refresh"
              minLength={2}
              required
            />
          </label>
          <label className="field">
            Description
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Goals, milestones, and outcomes"
              rows={3}
            />
          </label>
          <button className="button full" type="submit">
            Create project
          </button>
        </form>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2>Add member</h2>
          <span className="panel-muted">Admin only</span>
        </div>
        <form className="form" onSubmit={handleAddMember}>
          <label className="field">
            Member email
            <input
              type="email"
              value={memberEmail}
              onChange={(event) => setMemberEmail(event.target.value)}
              placeholder="member@company.com"
              required
              disabled={!selectedProject || !isAdmin}
            />
          </label>
          <label className="field">
            Role
            <select
              value={memberRole}
              onChange={(event) =>
                setMemberRole(event.target.value as "admin" | "member")
              }
              disabled={!selectedProject || !isAdmin}
            >
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          <button
            className="button full"
            type="submit"
            disabled={!selectedProject || !isAdmin}
          >
            Add member
          </button>
          {!selectedProject ? (
            <p className="muted">Select a project to add members.</p>
          ) : !isAdmin ? (
            <p className="muted">Only admins can add members.</p>
          ) : null}
        </form>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2>Team members</h2>
          <span className="panel-muted">Current project</span>
        </div>
        {selectedProjectDetail?.members?.length ? (
          <div className="member-list">
            {selectedProjectDetail.members.map((member) => {
              const userInfo =
                typeof member.user === "string"
                  ? { _id: member.user, name: "Member", email: "" }
                  : member.user;
              return (
                <div key={userInfo._id} className="member-item">
                  <div>
                    <p className="task-title">{userInfo.name}</p>
                    <p className="task-meta">{userInfo.email}</p>
                  </div>
                  <span className="pill outline">{member.role}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="muted">No members to show yet.</p>
        )}
      </div>
    </div>
  );
};

export default ProjectsPage;
