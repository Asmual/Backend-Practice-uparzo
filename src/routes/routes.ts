import { Router } from "express";
import { authRouter } from "../modules/auth/auth.route.js";
import { redisDemo } from "../modules/redis/redis-demo.js";

const routes: Router = Router();

const modulesRoute = [
  {
    path: "/auth",
    route: authRouter,
  },
  {
    path: "/redis-demo",
    route: redisDemo,
  },
];

modulesRoute.forEach((route) => routes.use(route.path, route.route));

export default routes;
