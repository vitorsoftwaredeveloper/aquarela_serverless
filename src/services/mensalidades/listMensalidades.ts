import { MensalidadeRepository } from "../../repositories/mensalidade.repository";
import { IMensalidade } from "../../types/mensalidades";
import { IUsuario } from "../../types/usuarios";
import { loadCriancaAcessivel } from "../shared/criancaAccess";
import { atualizarMensalidadesAtrasadas } from "../shared/mensalidadeStatus";

export const listMensalidadesService = async (
  requester: IUsuario,
  criancaId: string,
  ano?: number,
): Promise<IMensalidade[]> => {
  await loadCriancaAcessivel(requester, criancaId);

  const query: Record<string, unknown> = { criancaId };
  if (ano) {
    query.ano = ano;
  }

  await atualizarMensalidadesAtrasadas(query);

  return MensalidadeRepository.find(query, null, {
    sort: { ano: 1, mes: 1 },
  });
};
