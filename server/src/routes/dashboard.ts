import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import Project from "../models/Project";
import Task from "../models/Task";

const router = Router();

router.use(requireAuth);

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

    const member = project.members.find(
      (entry) => entry.user.toString() === userId
    );
    if (!member) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const taskQuery =
      member.role === "admin"
        ? { project: projectId }
        : { project: projectId, assignee: userId };

    const tasks = await Task.find(taskQuery).populate("assignee", "name email");
    const now = new Date();

    const summary = {
      totalTasks: tasks.length,
      byStatus: {
        todo: 0,
        in_progress: 0,
        done: 0,
      },
      overdueTasks: 0,
      tasksPerUser: [] as Array<{ userId: string; name: string; count: number }>,
    };

    const countsByUser = new Map<string, { name: string; count: number }>();

    for (const task of tasks) {
      summary.byStatus[task.status] += 1;
      if (task.dueDate && task.dueDate < now && task.status !== "done") {
        summary.overdueTasks += 1;
      }

      if (member.role === "admin" && task.assignee) {
        if (typeof task.assignee === "object") {
          const assignee = task.assignee as unknown as { _id: string; name: string };
          const key = assignee._id.toString();
          const current =
            countsByUser.get(key) ?? { name: assignee.name, count: 0 };
          current.count += 1;
          countsByUser.set(key, current);
        }
      }
    }

    if (member.role === "admin") {
      summary.tasksPerUser = Array.from(countsByUser.entries()).map(
        ([userIdKey, value]) => ({
          userId: userIdKey,
          name: value.name,
          count: value.count,
        })
      );
    }

    res.status(200).json(summary);
  } catch (error) {
    next(error);
  }
});

export default router;
