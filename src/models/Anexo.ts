import { Schema } from "mongoose";

export const camposAnexo = {
  key: { type: String, required: true },
  nome: { type: String, required: true },
  contentType: { type: String, required: true },
  tamanho: { type: Number, required: true },
};

export const AnexoSchema = new Schema(camposAnexo, { _id: false });
