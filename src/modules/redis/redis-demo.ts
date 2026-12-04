import { Request, Response, Router } from "express";
import { redisClient } from "../../config/redis.config.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { ApiError } from "../../utils/ApiError.js";
import { catchAsync } from "../../utils/catchAsync.js";

const router: Router = Router();

// 1. SET (String / JSON permanently)
router.post(
  "/set",
  catchAsync(async (req: Request, res: Response) => {
    const { key, value } = req.body;
    await redisClient.set(String(key), JSON.stringify(value));
    ApiResponse.success(res, { key, value }, `Saved '${key}' permanently.`);
  })
);

// 2. GET (Retrieve & parse JSON)
router.get(
  "/get/:key",
  catchAsync(async (req: Request, res: Response) => {
    const key = String(req.params.key);
    const data = await redisClient.get(key);

    if (!data) {
      throw new ApiError(404, "Key not found or expired");
    }

    ApiResponse.success(res, JSON.parse(data), "Data retrieved successfully.");
  })
);

// 3. SET WITH TTL (Auto-expire for OTPs & temporary cache)
router.post(
  "/set-ttl",
  catchAsync(async (req: Request, res: Response) => {
    const { key, value, seconds = 120 } = req.body;
    await redisClient.set(String(key), JSON.stringify(value), {
      EX: Number(seconds),
    });

    ApiResponse.success(
      res,
      { key, expiresIn: `${seconds}s` },
      `Saved '${key}' for ${seconds} seconds.`
    );
  })
);

// 4. CHECK REMAINING TTL
router.get(
  "/ttl/:key",
  catchAsync(async (req: Request, res: Response) => {
    const key = String(req.params.key);
    const remainingSeconds = await redisClient.ttl(key);

    if (remainingSeconds === -2) {
      throw new ApiError(404, "Key not found or expired");
    }

    ApiResponse.success(res, { key, remainingSeconds }, "TTL fetched.");
  })
);

// 5. ATOMIC COUNTER (INCR for page views, rate limiting)
router.post(
  "/views/:page",
  catchAsync(async (req: Request, res: Response) => {
    const page = String(req.params.page);
    const redisKey = `views:${page}`;
    const totalViews = await redisClient.incr(redisKey);

    ApiResponse.success(res, { page, totalViews }, "View count incremented.");
  })
);

// 6. HASH (Save & fetch structured object fields)
router.post(
  "/user-hash",
  catchAsync(async (req: Request, res: Response) => {
    const { userId, name, role, email } = req.body;
    const redisKey = `user:${userId}`;

    await redisClient.hSet(redisKey, {
      name: String(name),
      role: String(role),
      email: String(email),
    });
    const savedUser = await redisClient.hGetAll(redisKey);

    ApiResponse.success(res, savedUser, "User hash saved.");
  })
);

router.get(
  "/user-hash/:userId",
  catchAsync(async (req: Request, res: Response) => {
    const userId = String(req.params.userId);
    const redisKey = `user:${userId}`;
    const user = await redisClient.hGetAll(redisKey);

    if (!Object.keys(user).length) {
      throw new ApiError(404, "Key not found or expired");
    }

    ApiResponse.success(res, user, "User hash retrieved.");
  })
);

export const redisDemo = router;
