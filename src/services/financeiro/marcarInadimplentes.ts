import { MensalidadeRepository } from "../../repositories/mensalidade.repository";
import { getConfigPrecosService } from "../configPrecos/getConfigPrecos";
import { somarDiasBrasil } from "../../utils/date";
import { STATUS_EM_ABERTO } from "../../types/mensalidades";

/**
 * Marca `inadimplenteDesde` nas mensalidades não pagas cuja carência já
 * venceu: `vencimento + configPrecos.inadimplencia.diasCarencia`. A conta é
 * por mensalidade — o `diaVencimento` de cada criança manda, não existe corte
 * de calendário comum a todo mundo. Só grava — nunca desmarca: a limpeza do
 * campo é responsabilidade exclusiva do caminho de pagamento (PIX, webhook ou
 * manual), que roda na mesma transação da baixa. Idempotente por construção:
 * o filtro já exclui quem tem o campo setado, então reexecuções no mesmo dia
 * não reprocessam nada.
 */
export const marcarInadimplentesService = async (
  filtro: { criancaId?: string } = {},
): Promise<{
  marcadas: number;
}> => {
  const { inadimplencia } = await getConfigPrecosService();
  const { diasCarencia } = inadimplencia;

  const agora = new Date();

  const candidatas = await MensalidadeRepository.find({
    ...filtro,
    status: { $in: STATUS_EM_ABERTO },
    inadimplenteDesde: null,
  });

  const operacoes = candidatas.flatMap((mensalidade) => {
    const corte = somarDiasBrasil(
      new Date(mensalidade.vencimento),
      diasCarencia,
    );
    if (agora < corte) return [];
    return {
      updateOne: {
        filter: { _id: mensalidade._id },
        update: { $set: { inadimplenteDesde: corte } },
      },
    };
  });

  if (operacoes.length > 0) {
    await MensalidadeRepository.bulkWrite(operacoes);
  }

  return { marcadas: operacoes.length };
};
