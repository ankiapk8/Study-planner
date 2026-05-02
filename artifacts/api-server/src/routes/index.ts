import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import topicsRouter from "./topics";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(topicsRouter);

export default router;
