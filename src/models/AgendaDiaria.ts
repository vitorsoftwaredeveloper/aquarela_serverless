import { Schema } from "mongoose";
import { AnexoSchema } from "./Anexo";
import { ACEITACOES, HUMORES, REFEICOES, STATUS_PRESENCA, STATUS_TAREFA_CASA, TIPOS_INTERCORRENCIA } from "../types/agendas";

const AlimentacaoItemSchema = new Schema(
  {
    refeicao: {
      type: String,
      enum: REFEICOES,
      required: true,
    },
    aceitacao: {
      type: String,
      enum: ACEITACOES,
      required: true,
    },
    obs: { type: String },
  },
  { _id: false },
);

const SonoItemSchema = new Schema(
  {
    inicio: { type: String, required: true },
    fim: { type: String, required: true },
  },
  { _id: false },
);

const HigieneSchema = new Schema(
  {
    fraldas: { type: Number },
    obs: { type: String },
  },
  { _id: false },
);

const MedicacaoAdministradaSchema = new Schema(
  {
    nome: { type: String, required: true },
    dose: { type: String, required: true },
    hora: { type: String, required: true },
    aplicadaPor: { type: String, required: true },
  },
  { _id: false },
);

const IntercorrenciaSchema = new Schema(
  {
    tipo: {
      type: String,
      enum: TIPOS_INTERCORRENCIA,
      required: true,
    },
    descricao: { type: String, required: true },
    hora: { type: String, required: true },
    notificado: { type: Boolean, default: false },
  },
  { _id: false },
);

const TarefaCasaSchema = new Schema(
  {
    status: {
      type: String,
      enum: STATUS_TAREFA_CASA,
      required: true,
    },
    observacao: { type: String },
  },
  { _id: false },
);

const PresencaSchema = new Schema(
  {
    status: {
      type: String,
      enum: STATUS_PRESENCA,
      required: true,
    },
    horaChegada: { type: String },
    justificativa: { type: String },
  },
  { _id: false },
);

export const AgendaDiariaSchema = new Schema(
  {
    criancaId: {
      type: Schema.Types.ObjectId,
      ref: "criancas",
      required: true,
      index: true,
    },
    turmaId: { type: Schema.Types.ObjectId, ref: "turmas", required: true },
    data: { type: Date, required: true },
    registradoPor: {
      type: Schema.Types.ObjectId,
      ref: "professores",
      required: true,
    },
    alimentacao: { type: [AlimentacaoItemSchema], default: [] },
    sono: { type: [SonoItemSchema], default: [] },
    atividades: { type: [String], default: [] },
    humor: {
      type: String,
      enum: HUMORES,
    },
    higiene: { type: HigieneSchema },
    medicacoesAdministradas: { type: [MedicacaoAdministradaSchema], default: [] },
    intercorrencias: { type: [IntercorrenciaSchema], default: [] },
    observacoes: { type: String },
    tarefaCasa: { type: TarefaCasaSchema },
    presenca: { type: PresencaSchema },
    anexos: { type: [AnexoSchema], default: [] },
    enviadaEm: { type: Date, default: null },
    ultimoEnvioEm: { type: Date, default: null },
    enviosCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

AgendaDiariaSchema.index({ criancaId: 1, data: 1 }, { unique: true });
AgendaDiariaSchema.index({ criancaId: 1, data: -1 });
