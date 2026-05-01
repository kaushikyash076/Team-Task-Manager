import { Outlet } from "react-router-dom";

const AuthLayout = () => {
  return (
    <div className="auth-layout">
      <div className="auth-card">
        <div className="auth-header">
          <p className="eyebrow">Team Task Manager</p>
          <h1>Welcome back</h1>
          <p className="muted">Sign in or create an account to continue.</p>
        </div>
        <Outlet />
      </div>
      <div className="auth-panel">
        <div className="auth-panel-inner">
          <h2>Build momentum with your team.</h2>
          <p>
            Track projects, assign tasks, and stay aligned with a live dashboard
            that updates in real time.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
