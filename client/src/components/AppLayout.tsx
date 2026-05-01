import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getActiveProjectId } from "../lib/storage";

const AppLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const activeProjectId = getActiveProjectId();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app">
      <header className="topbar">
        <div>
          <p className="eyebrow">Team Task Manager</p>
          <h1>Workspace overview</h1>
        </div>
        <div className="topbar-actions">
          <button
            className="button ghost"
            type="button"
            onClick={() => navigate("/projects")}
          >
            {activeProjectId ? "Switch project" : "Select project"}
          </button>
          <button
            className="button"
            type="button"
            onClick={() => navigate("/tasks")}
          >
            New task
          </button>
        </div>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <div className="profile">
            <div className="avatar">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : "TM"}
            </div>
            <div>
              <p className="name">{user?.name ?? "Team member"}</p>
              <p className="role">{user?.email ?? ""}</p>
            </div>
          </div>

          <nav className="nav">
            <NavLink className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} to="/">
              Dashboard
            </NavLink>
            <NavLink className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} to="/projects">
              Projects
            </NavLink>
            <NavLink className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} to="/tasks">
              Tasks
            </NavLink>
            <NavLink className={({ isActive }) => `nav-item${isActive ? " active" : ""}`} to="/team">
              Team
            </NavLink>
          </nav>

          <div className="panel slim">
            <p className="panel-title">Quick actions</p>
            <button className="button ghost full" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        </aside>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
