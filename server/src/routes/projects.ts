import { Router } from "express";
import { z } from "zod";
import Project, { ProjectDocument } from "../models/Project";
import User from "../models/User";
import { requireAuth } from "../middleware/auth";

const router = Router();

const projectSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
});

const memberSchema = z.object({
  email: z.string().email(),
  role: z.enum(["admin", "member"]).optional(),
});

const getMemberRole = (project: ProjectDocument, userId: string) => {
  const member = project.members.find(
    (entry) => entry.user.toString() === userId
  );
  return member?.role ?? null;
};

router.use(requireAuth);

router.post("/", async (req, res, next) => {
  try {
    const data = projectSchema.parse(req.body);
    const userId = req.user?.id as string;

    const project = await Project.create({
      name: data.name,
      description: data.description,
      createdBy: userId,
      members: [{ user: userId, role: "admin" }],
    });

    res.status(201).json(project);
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
    const projects = await Project.find({ "members.user": userId }).sort({
      createdAt: -1,
    });
    res.status(200).json(projects);
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const userId = req.user?.id as string;
    const project = await Project.findOne({
      _id: req.params.id,
      "members.user": userId,
    }).populate("members.user", "name email");

    if (!project) {
      res.status(404).json({ message: "Project not found" });
      return;
    }

    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
});

router.post("/:id/members", async (req, res, next) => {
  try {
    const data = memberSchema.parse(req.body);
    const userId = req.user?.id as string;

    const project = await Project.findById(req.params.id);
    if (!project) {
      res.status(404).json({ message: "Project not found" });
      return;
    }

    const role = getMemberRole(project, userId);
    if (role !== "admin") {
      res.status(403).json({ message: "Admin access required" });
      return;
    }

    const member = await User.findOne({ email: data.email });
    if (!member) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    const alreadyMember = project.members.some(
      (entry) => entry.user.toString() === member._id.toString()
    );
    if (alreadyMember) {
      res.status(409).json({ message: "User already in project" });
      return;
    }

    project.members.push({ user: member._id, role: data.role ?? "member" });
    await project.save();

    res.status(200).json(project);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ message: "Invalid input", issues: error.issues });
      return;
    }
    next(error);
  }
});

router.delete("/:id/members/:memberId", async (req, res, next) => {
  try {
    const userId = req.user?.id as string;
    const project = await Project.findById(req.params.id);
    if (!project) {
      res.status(404).json({ message: "Project not found" });
      return;
    }

    const role = getMemberRole(project, userId);
    if (role !== "admin") {
      res.status(403).json({ message: "Admin access required" });
      return;
    }

    project.members.pull({ user: req.params.memberId });
    await project.save();

    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
});

export default router;
