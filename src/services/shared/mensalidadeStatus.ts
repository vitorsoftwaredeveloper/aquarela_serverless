import { MensalidadeRepository } from "../../repositories/mensalidade.repository";
import { hojeMeiaNoiteBrasil } from "../../utils/date";

export const atualizarMensalidadesAtrasadas = async (
  filter: Record<string, unknown>,
): Promise<void> => {
  await MensalidadeRepository.updateMany(
    {
      ...filter,
      status: "aberto",
      vencimento: { $lt: hojeMeiaNoiteBrasil() },
    },
    { $set: { status: "atrasado" } },
  );
};
