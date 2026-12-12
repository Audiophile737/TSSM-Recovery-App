import { Router, type IRouter } from "express";
import { demoUserMiddleware } from "../middlewares/demo-user";
import healthRouter from "./health";
import checkinsRouter from "./checkins";
import companionRouter from "./companion";
import companionIntroRouter from "./companion-intro";
import dataRouter from "./data";
import memoryRouter from "./memory";
import privacyRouter from "./privacy";

const router: IRouter = Router();

router.use(healthRouter);
router.use(demoUserMiddleware);
router.use(checkinsRouter);
router.use(companionRouter);
router.use(companionIntroRouter);
router.use(dataRouter);
router.use(memoryRouter);
router.use(privacyRouter);

export default router;
