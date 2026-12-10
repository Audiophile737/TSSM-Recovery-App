import { Router, type IRouter } from "express";
import {
  PreviewCompanionContextHeader,
  PreviewCompanionContextResponse,
} from "@workspace/api-zod";
import { buildCompanionContext } from "../lib/companion-context";
import { getDemoUserId } from "../middlewares/demo-user";

const router: IRouter = Router();

router.get("/companion/context-preview", async (req, res): Promise<void> => {
  if (process.env.NODE_ENV === "production") {
    res.status(404).json({ error: "Not found." });
    return;
  }
  PreviewCompanionContextHeader.parse({
    "X-Demo-User": req.get("X-Demo-User"),
  });
  const result = await buildCompanionContext(getDemoUserId(req));
  res.json(PreviewCompanionContextResponse.parse(result));
});

export default router;
