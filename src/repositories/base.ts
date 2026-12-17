import {
  DeleteResult,
  Model,
  PipelineStage,
  Schema,
  UpdateResult,
  model,
  models,
} from "mongoose";
import { db } from "../libs/mongo";

export type Filtro = Record<string, any>;
export type Opcoes = Record<string, any>;
export type AtualizacaoEmLote = {
  updateOne: { filter: Filtro; update: Filtro };
};
export type Projecao = Record<string, 0 | 1> | null;

export function createInstanceMongoose<T>(
  modelName: string,
  schema: Schema<any>,
) {
  const mongooseModel: Model<any> =
    models[modelName] || model(modelName, schema);

  return {
    insertOne: async (data: Filtro, options?: Opcoes): Promise<T> => {
      await db();
      const document = await new mongooseModel(data).save({ ...options });
      return document.toObject() as T;
    },
    updateOne: async (
      filter: Filtro,
      data: Filtro,
      options?: Opcoes,
    ): Promise<UpdateResult> => {
      await db();
      return mongooseModel.updateOne(filter, data, { ...options });
    },
    updateMany: async (
      filter: Filtro,
      data: Filtro | Filtro[],
      options?: Opcoes,
    ): Promise<UpdateResult> => {
      await db();
      return mongooseModel.updateMany(filter, data, { ...options });
    },
    bulkWrite: async (operacoes: AtualizacaoEmLote[]) => {
      await db();
      return mongooseModel.bulkWrite(operacoes);
    },
    findOne: async (
      filter: Filtro,
      projection?: Projecao,
    ): Promise<T | null> => {
      await db();
      return mongooseModel.findOne(filter, projection, {
        lean: true,
      }) as unknown as Promise<T | null>;
    },
    find: async (
      filter: Filtro,
      projection?: Projecao,
      options?: Opcoes,
    ): Promise<T[]> => {
      await db();
      return mongooseModel.find(filter, projection, {
        ...options,
        lean: true,
      }) as unknown as Promise<T[]>;
    },
    findById: async (
      id: unknown,
      projection?: Projecao,
    ): Promise<T | null> => {
      await db();
      return mongooseModel.findById(id, projection, {
        lean: true,
      }) as unknown as Promise<T | null>;
    },
    aggregate: async <R>(pipeline: PipelineStage[]): Promise<R[]> => {
      await db();
      return mongooseModel.aggregate<R>(pipeline);
    },
    distinct: async <V>(campo: string): Promise<V[]> => {
      await db();
      return mongooseModel.distinct(campo) as unknown as Promise<V[]>;
    },
    deleteOne: async (
      filter: Filtro,
      options?: Opcoes,
    ): Promise<DeleteResult> => {
      await db();
      return mongooseModel.deleteOne(filter, { ...options });
    },
    deleteMany: async (filter: Filtro): Promise<DeleteResult> => {
      await db();
      return mongooseModel.deleteMany(filter);
    },
    count: async (filter: Filtro): Promise<number> => {
      await db();
      return mongooseModel.countDocuments(filter);
    },
  };
}
