import { MensalidadeRepository } from "../../repositories/mensalidade.repository";

export const atualizarMensalidadesAtrasadas = async (
  filter: Record<string, unknown>,
): Promise<void> => {
  await MensalidadeRepository.updateMany(
    { ...filter, status: "aberto", vencimento: { $lt: new Date() } },
    { $set: { status: "atrasado" } },
  );
};
