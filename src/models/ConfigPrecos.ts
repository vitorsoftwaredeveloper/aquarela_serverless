import { Schema } from "mongoose";
import { TIPOS_PLANO } from "../types/configPrecos";

const DescontoSchema = new Schema(
  {
    meses: { type: Number, required: true, min: 1 },
    percentual: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false },
);

const PlanoSchema = new Schema(
  {
    nome: { type: String, required: true, trim: true },
    tipo: { type: String, enum: TIPOS_PLANO, required: true },
    valorMensal: { type: Number, required: true, min: 0 },
    valorDiario: { type: Number, min: 0 },
    descontos: { type: [DescontoSchema], default: [] },
  },
  { _id: false },
);

const InadimplenciaSchema = new Schema(
  {
    diasCarencia: { type: Number, required: true, min: 0, max: 365 },
  },
  { _id: false },
);

export const ConfigPrecosSchema = new Schema(
  {
    _id: { type: String, default: "singleton" },
    planos: { type: [PlanoSchema], default: [] },
    inadimplencia: { type: InadimplenciaSchema },
    atualizadoPor: { type: Schema.Types.ObjectId, ref: "usuarios" },
  },
  { timestamps: true },
);
