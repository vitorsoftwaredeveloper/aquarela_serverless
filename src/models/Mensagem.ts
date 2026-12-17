import { Schema } from "mongoose";
import { TAMANHO_MAXIMO_MENSAGEM } from "../types/mensagens";
import { AnexoSchema } from "./Anexo";

export const MensagemSchema = new Schema(
  {
    criancaId: {
      type: Schema.Types.ObjectId,
      ref: "criancas",
      required: true,
    },
    turmaId: { type: Schema.Types.ObjectId, ref: "turmas" },
    autorId: { type: Schema.Types.ObjectId, ref: "usuarios", required: true },
    autorNome: { type: String, required: true },
    autorPapel: {
      type: String,
      enum: ["professor", "responsavel"],
      required: true,
    },
    corpo: { type: String, required: true, trim: true, maxlength: TAMANHO_MAXIMO_MENSAGEM },
    anexos: { type: [AnexoSchema], default: [] },
  },
  { timestamps: true },
);

MensagemSchema.index({ criancaId: 1, createdAt: -1 });
