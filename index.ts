import { Router, type IRouter } from "express";
import healthRouter from "./health";
import customersRouter from "./customers";
import jobsRouter from "./jobs";

const router: IRouter = Router();

router.use(healthRouter);
router.use(customersRouter);
router.use(jobsRouter);

export default router;
