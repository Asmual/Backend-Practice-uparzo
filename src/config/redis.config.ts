import { createClient } from "redis";
import { env } from "./env.config.js";

export const redisClient = createClient({
  url: env.redis_url,
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        console.error("Redis max reconnection attempts reached.");
        return new Error("Redis max retries exceeded");
      }
      // Exponential backoff up to 3 seconds
      return Math.min(retries * 100, 3000);
    },
  },
});

redisClient.on("error", (err) => {
  console.error("Redis Client Error:", err);
});

redisClient.on("connect", () => {
  console.log("Connecting to Redis...");
});

redisClient.on("ready", () => {
  console.log("Redis connected and ready");
});

export const connectRedis = async (): Promise<void> => {
  if (!redisClient.isOpen && env.redis_url) {
    await redisClient.connect();
  }
};
