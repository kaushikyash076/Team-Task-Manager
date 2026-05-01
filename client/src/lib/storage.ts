const ACTIVE_PROJECT_KEY = "ttm_active_project";

export const getActiveProjectId = (): string | null =>
  localStorage.getItem(ACTIVE_PROJECT_KEY);

export const setActiveProjectId = (projectId: string) =>
  localStorage.setItem(ACTIVE_PROJECT_KEY, projectId);

export const clearActiveProjectId = () =>
  localStorage.removeItem(ACTIVE_PROJECT_KEY);
