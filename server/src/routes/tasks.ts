import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth";
import Project, { ProjectDocument } from "../models/Project";
import Task from "../models/Task";

const router = Router();

const createTaskSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().min(2),
  description: z.string().optional(),
  dueDate: z.string().datetime().optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  assignee: z.string().optional(),
});

const updateTaskSchema = z.object({
  title: z.string().min(2).optional(),
  description: z.string().optional(),
  dueDate: z.string().datetime().optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional(),
  assignee: z.string().optional(),
});

const getProjectRole = (project: ProjectDocument, userId: string) => {
  const member = project.members.find(
    (entry) => entry.user.toString() === userId
  );
  return member?.role ?? null;
};

router.use(requireAuth);

router.post("/", async (req, res, next) => {
  try {
    const data = createTaskSchema.parse(req.body);
    const userId = req.user?.id as string;

    const project = await Project.findById(data.projectId);
    if (!project) {
      res.status(404).json({ message: "Project not found" });
      return;
    }

    const role = getProjectRole(project, userId);
    if (role !== "admin") {
      res.status(403).json({ message: "Admin access required" });
      return;
    }

    const task = await Task.create({
      project: project._id,
      title: data.title,
      description: data.description,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      priority: data.priority ?? "medium",
      assignee: data.assignee ?? undefined,
      createdBy: userId,
    });

    res.status(201).json(task);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: "Invalid input", issues: error.issues });
      return;
    }
    next(error);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const userId = req.user?.id as string;
    const projectId = req.query.projectId?.toString();
    if (!projectId) {
      res.status(400).json({ message: "projectId is required" });
      return;
    }

    const project = await Project.findById(projectId);
    if (!project) {
      res.status(404).json({ message: "Project not found" });
      return;
    }

    const role = getProjectRole(project, userId);
    if (!role) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const query = role === "admin" ? { project: projectId } : {
      project: projectId,
      assignee: userId,
    };

    const tasks = await Task.find(query)
      .populate("assignee", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(tasks);
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const data = updateTaskSchema.parse(req.body);
    const userId = req.user?.id as string;

    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404).json({ message: "Task not found" });
      return;
    }

    const project = await Project.findById(task.project);
    if (!project) {
      res.status(404).json({ message: "Project not found" });
      return;
    }

    const role = getProjectRole(project, userId);
    if (!role) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    if (role === "member" && task.assignee?.toString() !== userId) {
      res.status(403).json({ message: "Members can update assigned tasks only" });
      return;
    }

    if (role === "member") {
      if (data.status) {
        task.status = data.status;
      }
    } else {
      if (data.title) task.title = data.title;
      if (data.description !== undefined) task.description = data.description;
      if (data.dueDate) task.dueDate = new Date(data.dueDate);
      if (data.priority) task.priority = data.priority;
      if (data.status) task.status = data.status;
      if (data.assignee !== undefined) task.assignee = data.assignee as any;
    }

    await task.save();
    res.status(200).json(task);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: "Invalid input", issues: error.issues });
      return;
    }
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const userId = req.user?.id as string;
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404).json({ message: "Task not found" });
      return;
    }

    const project = await Project.findById(task.project);
    if (!project) {
      res.status(404).json({ message: "Project not found" });
      return;
    }

    const role = getProjectRole(project, userId);
    if (role !== "admin") {
      res.status(403).json({ message: "Admin access required" });
      return;
    }

    await task.deleteOne();
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

export default router;
