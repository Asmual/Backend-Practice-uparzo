import bcrypt from "bcrypt";
import { randomInt } from "node:crypto";
import { StatusCodes } from "http-status-codes";
import { prisma } from "../../config/prisma.config.js";
import { redisClient } from "../../config/redis.config.js";
import { ApiError } from "../../utils/ApiError.js";
import { ILoginPayload, IRegisterUser, IUserResponse } from "./auth.types.js";
import { uploadImage } from "../../utils/imgeUpload.js";
import { sendEmail } from "../../utils/email/sendEmail.js";

const mockUser = {
  id: "usr_101",
  name: "refat",
  email: "refat@gmail.com",
  password: "1234",
};

const login = (payload: ILoginPayload): IUserResponse => {
  const { email, password } = payload;

  if (mockUser.email !== email) {
    throw new ApiError(404, "User not found");
  }

  if (mockUser.password !== password) {
    throw new ApiError(401, "Wrong Pass");
  }

  return {
    id: mockUser.id,
    name: mockUser.name,
    email: mockUser.email,
  };
};

const registerUser = async (payload: IRegisterUser, avatarBuffer?: Buffer) => {
  let avatarKey: string | null = null;
  let avatarUrl: string | null = null;

  if (avatarBuffer) {
    try {
      const uploaded = await uploadImage(avatarBuffer, { folder: "avatar" });
      avatarKey = uploaded.key;
      avatarUrl = uploaded.url;
    } catch (uploadError) {
      console.error("Avatar upload failed:", uploadError);
    }
  }

  const isExistUser = await prisma.user.findUnique({
    where: { email: payload.email },
  });

  if (isExistUser) {
    throw new ApiError(StatusCodes.CONFLICT, "User already exist");
  }

  const hashedPassword = await bcrypt.hash(payload.password, 10);

  const newUser = await prisma.user.create({
    data: {
      name: payload.name,
      email: payload.email,
      password: hashedPassword,
      avatar: avatarUrl,
      imgKey: avatarKey,
    },
    omit: {
      password: true,
    },
  });

  // Generate 6-digit OTP and store in Redis with 5 minutes expiration
  const otp = randomInt(100000, 999999).toString();
  if (redisClient.isOpen) {
    await redisClient.set(`otp:${newUser.email}`, otp, { EX: 300 });
  }

  // Send OTP verification email in background
  try {
    await sendEmail({
      to: newUser.email,
      subject: "Verify Your Email Address",
      html: `<p>Hi ${newUser.name},</p><p>Your verification OTP is: <strong>${otp}</strong>. It expires in 5 minutes.</p>`,
    });
    console.log("OTP email sent successfully to", newUser.email);
  } catch (emailError) {
    console.error("OTP email failed to send:", emailError);
  }

  return newUser;
};

export const authService = {
  login,
  registerUser,
};
