import type { RequestHandler } from "express";

const DEMO_USER_IDS = new Set(["alex", "sam", "jordan"]);

declare global {
  namespace Express {
    interface Request {
      demoUserId?: string;
    }
  }
}

export const demoUserMiddleware: RequestHandler = (req, res, next) => {
  const demoUserId = req.get("X-Demo-User");
  if (!demoUserId || !DEMO_USER_IDS.has(demoUserId)) {
    res.status(401).json({ error: "A valid demo persona is required." });
    return;
  }
  req.demoUserId = demoUserId;
  next();
};

export function getDemoUserId(req: Express.Request): string {
  if (!req.demoUserId) throw new Error("Demo persona context is missing");
  return req.demoUserId;
}
