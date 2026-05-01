import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

interface JwtPayload {
  sub: string;
}

export const requireAuth = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ message: "Missing auth token" });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    res.status(500).json({ message: "JWT_SECRET is not set" });
    return;
  }

  const token = header.replace("Bearer ", "").trim();
  try {
    const payload = jwt.verify(token, secret) as JwtPayload;
    req.user = { id: payload.sub };
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid auth token" });
  }
};
