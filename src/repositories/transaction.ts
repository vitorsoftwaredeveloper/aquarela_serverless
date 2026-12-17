import mongoose, { ClientSession } from "mongoose";
import { db } from "../libs/mongo";

export const withTransaction = async <T>(
  operacao: (session: ClientSession) => Promise<T>,
): Promise<T> => {
  await db();
  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(() => operacao(session));
  } finally {
    await session.endSession();
  }
};
