import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { IPagamento } from "../../types/pagamentos";
import { IUsuario } from "../../types/usuarios";
import { loadCriancaAcessivel } from "../shared/criancaAccess";
import { buscarPagamento } from "./buscarPagamento";
import { sincronizarComProvedor } from "./sincronizarComProvedor";

const INTERVALO_MINIMO_CONSULTA_PROVEDOR_MS = 10_000;

const deveConsultarProvedor = (pagamento: IPagamento): boolean => {
  if (pagamento.status !== "pendente" || !pagamento.providerPaymentId) {
    return false;
  }

  const ultimaConsulta = pagamento.ultimaConsultaProvedorEm;
  if (!ultimaConsulta) {
    return true;
  }

  return (
    Date.now() - new Date(ultimaConsulta).getTime() >=
    INTERVALO_MINIMO_CONSULTA_PROVEDOR_MS
  );
};

const sincronizar = async (pagamento: IPagamento): Promise<void> => {
  try {
    await PagamentoRepository.updateOne(
      { _id: pagamento._id },
      { $set: { ultimaConsultaProvedorEm: new Date() } },
    );
    await sincronizarComProvedor(pagamento.providerPaymentId as string);
  } catch (error) {
    console.error("consulta ao MercadoPago no polling de status falhou", {
      txid: pagamento.txid,
      providerPaymentId: pagamento.providerPaymentId,
      message: (error as Error)?.message,
    });
  }
};

const semQrDepoisDePago = async (pagamento: IPagamento): Promise<IPagamento> => {
  const { qrBase64, pixCopiaECola, ...semQr } = pagamento;
  if (pagamento.status !== "pago" || !(qrBase64 || pixCopiaECola)) {
    return pagamento;
  }

  await PagamentoRepository.updateOne(
    { _id: pagamento._id },
    { $unset: { qrBase64: "", pixCopiaECola: "" } },
  );
  return semQr;
};

export const getPagamentoStatusService = async (
  requester: IUsuario,
  txid: string,
): Promise<IPagamento | null> => {
  const pagamento = await buscarPagamento({ txid });
  await loadCriancaAcessivel(requester, pagamento.criancaId);

  if (!deveConsultarProvedor(pagamento)) return semQrDepoisDePago(pagamento);

  await sincronizar(pagamento);
  return PagamentoRepository.findOne({ txid });
};
