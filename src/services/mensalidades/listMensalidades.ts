import { MensalidadeRepository } from "../../repositories/mensalidade.repository";
import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { IMensalidade } from "../../types/mensalidades";
import { IPagamento } from "../../types/pagamentos";
import { IUsuario } from "../../types/usuarios";
import { idsUnicos, indexarPorId } from "../../utils/colecoes";
import { loadCriancaAcessivel } from "../shared/criancaAccess";
import { atualizarMensalidadesAtrasadas } from "../shared/mensalidadeStatus";

type IResumoPagamento = Pick<IPagamento, "metodo" | "pagoEm" | "txid" | "valor">;

export type IMensalidadeComPagamento = IMensalidade & {
  pagamento?: IResumoPagamento;
};

export const listMensalidadesService = async (
  requester: IUsuario,
  criancaId: string,
  ano?: number,
): Promise<IMensalidadeComPagamento[]> => {
  await loadCriancaAcessivel(requester, criancaId);

  const query: Record<string, unknown> = { criancaId };
  if (ano) {
    query.ano = ano;
  }

  await atualizarMensalidadesAtrasadas(query);

  const mensalidades = await MensalidadeRepository.find(query, null, {
    sort: { ano: 1, mes: 1 },
  });

  const pagamentoIds = idsUnicos(
    mensalidades.map((mensalidade) => mensalidade.pagamentoId),
  );
  if (pagamentoIds.length === 0) return mensalidades;

  const pagamentoPorId = indexarPorId(
    await PagamentoRepository.find(
      { _id: { $in: pagamentoIds } },
      { metodo: 1, pagoEm: 1, txid: 1, valor: 1 },
    ),
  );

  return mensalidades.map((mensalidade) => {
    const pagamento =
      mensalidade.pagamentoId &&
      pagamentoPorId.get(String(mensalidade.pagamentoId));
    return pagamento
      ? {
          ...mensalidade,
          pagamento: {
            metodo: pagamento.metodo,
            pagoEm: pagamento.pagoEm,
            txid: pagamento.txid,
            valor: pagamento.valor,
          },
        }
      : mensalidade;
  });
};
