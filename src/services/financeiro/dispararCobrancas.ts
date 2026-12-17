import { MensalidadeRepository } from "../../repositories/mensalidade.repository";
import { CriancaRepository } from "../../repositories/crianca.repository";
import { DispositivoRepository } from "../../repositories/dispositivo.repository";
import { enviarNotificacao } from "../notificacoes/enviarNotificacao";
import { hojeMeiaNoiteBrasil, inicioMesCalendario } from "../../utils/date";
import {
  acrescentarNoGrupo,
  idsUnicos,
  indexarPorId,
} from "../../utils/colecoes";
import {
  GatilhoCobranca,
  ICobranca,
  IMensalidade,
  STATUS_EM_ABERTO,
} from "../../types/mensalidades";
import { usuarioIdsVinculados } from "../shared/destinatarios";

export interface IResultadoDisparoCobrancas {
  dryRun: boolean;
  responsaveisNotificados: number;
  responsaveisSemToken: number;
  mensalidadesAtualizadas: number;
}

interface ItemCobranca {
  criancaNome: string;
  mes: number;
  ano: number;
}

function corpoNotificacao(itens: ItemCobranca[]): string {
  if (itens.length === 1) {
    const [item] = itens;
    return `A mensalidade de ${item.criancaNome} (${item.mes}/${item.ano}) está em aberto.`;
  }
  return `Você tem ${itens.length} mensalidades em aberto.`;
}

const agruparPorResponsavel = async (
  mensalidades: IMensalidade[],
): Promise<Map<string, ItemCobranca[]>> => {
  const criancaPorId = indexarPorId(
    await CriancaRepository.find(
      { _id: { $in: idsUnicos(mensalidades.map((item) => item.criancaId)) } },
      { nome: 1, responsaveis: 1 },
    ),
  );

  const porResponsavel = new Map<string, ItemCobranca[]>();
  for (const { criancaId, mes, ano } of mensalidades) {
    const crianca = criancaPorId.get(String(criancaId));
    for (const usuarioId of usuarioIdsVinculados(crianca?.responsaveis)) {
      acrescentarNoGrupo(porResponsavel, usuarioId, {
        criancaNome: crianca!.nome,
        mes,
        ano,
      });
    }
  }
  return porResponsavel;
};

export const dispararCobrancasService = async (
  gatilho: GatilhoCobranca,
  dryRun: boolean,
): Promise<IResultadoDisparoCobrancas> => {
  const hoje = hojeMeiaNoiteBrasil();
  const inicioProximoMes = inicioMesCalendario(
    hoje.getUTCFullYear(),
    hoje.getUTCMonth() + 2,
  );

  const candidatas = await MensalidadeRepository.find({
    status: { $in: STATUS_EM_ABERTO },
    vencimento: { $lt: inicioProximoMes },
  });

  const jaCobradaHoje = ({ cobrancas = [] }: IMensalidade) =>
    cobrancas.some(
      (cobranca) =>
        cobranca.gatilho === gatilho && new Date(cobranca.enviadaEm) >= hoje,
    );
  const pendentes = candidatas.filter((item) => !jaCobradaHoje(item));

  if (pendentes.length === 0) {
    return {
      dryRun,
      responsaveisNotificados: 0,
      responsaveisSemToken: 0,
      mensalidadesAtualizadas: 0,
    };
  }

  const porResponsavel = await agruparPorResponsavel(pendentes);
  const usuarioIds = [...porResponsavel.keys()];

  const dispositivos = await DispositivoRepository.find({
    usuarioId: { $in: usuarioIds },
  });
  const notificados = idsUnicos(
    dispositivos.map((dispositivo) => dispositivo.usuarioId),
  ).length;
  const resultado = {
    dryRun,
    responsaveisNotificados: notificados,
    responsaveisSemToken: usuarioIds.length - notificados,
  };

  if (dryRun) return { ...resultado, mensalidadesAtualizadas: 0 };

  await Promise.all(
    [...porResponsavel].map(([usuarioId, itens]) =>
      enviarNotificacao([usuarioId], {
        titulo: "Aquarela Kids",
        corpo: corpoNotificacao(itens),
        dados: { tipo: "cobranca", url: "/financeiro" },
      }),
    ),
  );

  const cobranca: ICobranca = {
    enviadaEm: new Date(),
    canal: "push",
    gatilho,
  };
  await MensalidadeRepository.bulkWrite(
    pendentes.map((mensalidade) => ({
      updateOne: {
        filter: { _id: mensalidade._id },
        update: {
          $push: {
            cobrancas: {
              $each: [cobranca],
              $slice: -12,
            },
          },
        },
      },
    })),
  );

  return { ...resultado, mensalidadesAtualizadas: pendentes.length };
};
