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

// 7. LIST (Recent activity feed / simple queue)
router.post(
  "/logs",
  catchAsync(async (req: Request, res: Response) => {
    const { action } = req.body;
    const redisKey = "activity:logs";

    await redisClient.lPush(redisKey, `${new Date().toISOString()} - ${action}`);
    await redisClient.lTrim(redisKey, 0, 9);

    const recentLogs = await redisClient.lRange(redisKey, 0, -1);
    ApiResponse.success(res, recentLogs, "Activity logged.");
  })
);

// 8. SET (Unique items — e.g., post likers)
router.post(
  "/likes/:postId",
  catchAsync(async (req: Request, res: Response) => {
    const postId = String(req.params.postId);
    const { userId } = req.body;
    const redisKey = `post:${postId}:likes`;

    await redisClient.sAdd(redisKey, String(userId));
    const totalLikes = await redisClient.sCard(redisKey);
    const likedBy = await redisClient.sMembers(redisKey);

    ApiResponse.success(res, { totalLikes, likedBy }, "Like recorded.");
  })
);

// 9. DELETE (Cache invalidation)
router.delete(
  "/delete/:key",
  catchAsync(async (req: Request, res: Response) => {
    const key = String(req.params.key);
    const deletedCount = await redisClient.del(key);

    if (!deletedCount) {
      throw new ApiError(404, "Key not found or expired");
    }

    ApiResponse.success(res, { key, deleted: true }, `Deleted '${key}'.`);
  })
);

// 10. LIST Queue Operations (LPUSH, RPUSH, LRANGE, LPOP, RPOP, LREM)
router.post(
  "/students/left",
  catchAsync(async (req: Request, res: Response) => {
    const { name } = req.body;
    const length = await redisClient.lPush("student", String(name));

    ApiResponse.success(res, { name, length }, "Item listed on the left.");
  })
);

router.post(
  "/students/right",
  catchAsync(async (req: Request, res: Response) => {
    const { name } = req.body;
    const length = await redisClient.rPush("student", String(name));

    ApiResponse.success(res, { name, length }, "Item listed on the right.");
  })
);

router.get(
  "/students",
  catchAsync(async (_req: Request, res: Response) => {
    const students = await redisClient.lRange("student", 0, -1);

    ApiResponse.success(res, students, "Students retrieved successfully.");
  })
);

router.delete(
  "/students/left",
  catchAsync(async (_req: Request, res: Response) => {
    const removed = await redisClient.lPop("student");

    if (!removed) {
      throw new ApiError(404, "List is empty");
    }

    ApiResponse.success(res, { removed }, `Removed '${removed}' from start.`);
  })
);

router.delete(
  "/students/right",
  catchAsync(async (_req: Request, res: Response) => {
    const removed = await redisClient.rPop("student");

    if (!removed) {
      throw new ApiError(404, "List is empty");
    }

    ApiResponse.success(res, { removed }, `Removed '${removed}' from end.`);
  })
);

router.delete(
  "/students/remove",
  catchAsync(async (req: Request, res: Response) => {
    const { name } = req.body;
    const removedCount = await redisClient.lRem("student", 0, String(name));

    if (!removedCount) {
      throw new ApiError(404, "Key not found or expired");
    }

    ApiResponse.success(
      res,
      { name, removedCount },
      `Removed '${name}' from list.`
    );
  })
);

export const redisDemo = router;
