import { Schema } from "mongoose";
import { METODOS_PAGAMENTO, PROVEDORES_PAGAMENTO, STATUS_PAGAMENTO } from "../types/pagamentos";

export const PagamentoSchema = new Schema(
  {
    mensalidadeId: {
      type: Schema.Types.ObjectId,
      ref: "mensalidades",
      required: true,
    },
    criancaId: { type: Schema.Types.ObjectId, ref: "criancas", required: true },
    metodo: {
      type: String,
      enum: METODOS_PAGAMENTO,
      required: true,
      default: "pix",
    },
    provedor: {
      type: String,
      enum: PROVEDORES_PAGAMENTO,
      required: true,
      default: "mercadopago",
    },
    txid: { type: String, required: true, unique: true },
    providerPaymentId: { type: String },
    valor: { type: Number, required: true },
    status: {
      type: String,
      enum: STATUS_PAGAMENTO,
      default: "pendente",
      index: true,
    },
    pixCopiaECola: { type: String },
    qrBase64: { type: String },
    recebidoPor: { type: Schema.Types.ObjectId, ref: "usuarios" },
    pagoEm: { type: Date },
    tentativasReconciliacao: { type: Number, default: 0 },
    ultimaConsultaProvedorEm: { type: Date },
  },
  { timestamps: true },
);

PagamentoSchema.index(
  { mensalidadeId: 1 },
  { unique: true, partialFilterExpression: { status: "pendente" } },
);

PagamentoSchema.index(
  { providerPaymentId: 1 },
  {
    unique: true,
    partialFilterExpression: { providerPaymentId: { $type: "string" } },
  },
);
