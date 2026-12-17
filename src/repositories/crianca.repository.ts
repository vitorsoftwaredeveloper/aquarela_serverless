import {
  createInstanceMongoose,
  Filtro,
  Opcoes,
  Projecao,
} from "./base";
import { CriancaSchema } from "../models/Crianca";
import { ICrianca } from "../types/criancas";
import {
  encryptCriancaFields,
  decryptCriancaFields,
} from "./transforms/criancaCrypto";

const base = createInstanceMongoose<ICrianca>("criancas", CriancaSchema);

const cifrarSet = async (data: Filtro): Promise<Filtro> =>
  data.$set
    ? { ...data, $set: await encryptCriancaFields(data.$set) }
    : data;

export const CriancaRepository = {
  insertOne: async (data: Filtro, options?: Opcoes): Promise<ICrianca> =>
    (await decryptCriancaFields(
      await base.insertOne(await encryptCriancaFields(data), options),
    )) as ICrianca,
  updateOne: async (filter: Filtro, data: Filtro, options?: Opcoes) =>
    base.updateOne(filter, await cifrarSet(data), options),
  updateMany: async (filter: Filtro, data: Filtro, options?: Opcoes) =>
    base.updateMany(filter, await cifrarSet(data), options),
  findOne: async (filter: Filtro, projection?: Projecao) =>
    decryptCriancaFields(await base.findOne(filter, projection)),
  find: async (
    filter: Filtro,
    projection?: Projecao,
    options?: Opcoes,
  ): Promise<ICrianca[]> => {
    const docs = await base.find(filter, projection, options);
    return Promise.all(
      docs.map(async (doc) => (await decryptCriancaFields(doc)) as ICrianca),
    );
  },
  findById: async (id: unknown, projection?: Projecao) =>
    decryptCriancaFields(await base.findById(id, projection)),
  deleteOne: base.deleteOne,
  count: base.count,
};
