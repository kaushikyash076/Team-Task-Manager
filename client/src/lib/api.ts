const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export type User = {
  id: string;
  name: string;
  email: string;
};

export type AuthResponse = {
  token: string;
  user: User;
};

export type Project = {
  _id: string;
  name: string;
  description?: string;
  members?: Array<{
    user: string | { _id: string; name: string; email: string };
    role: "admin" | "member";
  }>;
};

export type Task = {
  _id: string;
  title: string;
  description?: string;
  dueDate?: string;
  priority: "low" | "medium" | "high";
  status: "todo" | "in_progress" | "done";
  assignee?: { _id: string; name: string; email: string } | string | null;
};

export type DashboardSummary = {
  totalTasks: number;
  byStatus: { todo: number; in_progress: number; done: number };
  overdueTasks: number;
  tasksPerUser: Array<{ userId: string; name: string; count: number }>;
};

const getToken = () => {
  const raw = localStorage.getItem("ttm_auth");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { token?: string };
    return parsed.token ?? null;
  } catch {
    return null;
  }
};

const apiFetch = async <T>(path: string, options?: RequestInit): Promise<T> => {
  const token = getToken();
  const headers = new Headers(options?.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = "Request failed";
    try {
      const data = (await response.json()) as { message?: string };
      if (data?.message) message = data.message;
    } catch {
      // ignore json parse errors
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return (await response.json()) as T;
};

export const loginRequest = (email: string, password: string) =>
  apiFetch<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const registerRequest = (name: string, email: string, password: string) =>
  apiFetch<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });

export const getProjects = () => apiFetch<Project[]>("/api/projects");

export const getProjectById = (projectId: string) =>
  apiFetch<Project>(`/api/projects/${projectId}`);

export const createProject = (payload: {
  name: string;
  description?: string;
}) =>
  apiFetch<Project>("/api/projects", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const addProjectMember = (projectId: string, payload: {
  email: string;
  role?: "admin" | "member";
}) =>
  apiFetch<Project>(`/api/projects/${projectId}/members`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const getTasks = (projectId: string) =>
  apiFetch<Task[]>(`/api/tasks?projectId=${projectId}`);

export const createTask = (payload: {
  projectId: string;
  title: string;
  description?: string;
  dueDate?: string;
  priority?: "low" | "medium" | "high";
  assignee?: string;
}) =>
  apiFetch<Task>("/api/tasks", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateTask = (taskId: string, payload: Partial<{
  title: string;
  description?: string;
  dueDate?: string;
  priority?: "low" | "medium" | "high";
  status?: "todo" | "in_progress" | "done";
  assignee?: string | null;
}>) =>
  apiFetch<Task>(`/api/tasks/${taskId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });

export const getDashboardSummary = (projectId: string) =>
  apiFetch<DashboardSummary>(`/api/dashboard?projectId=${projectId}`);
