import { CriancaRepository } from "../../repositories/crianca.repository";
import { TurmaRepository } from "../../repositories/turma.repository";
import { ProfessorRepository } from "../../repositories/professor.repository";
import { enviarNotificacao } from "../notificacoes/enviarNotificacao";
import { hojeMeiaNoiteBrasil, diaMesDeData } from "../../utils/date";
import { ICrianca } from "../../types/criancas";
import {
  acrescentarNoGrupo,
  idsUnicos,
  indexarPorId,
} from "../../utils/colecoes";
import { usuarioIdsVinculados } from "../shared/destinatarios";

export interface IResultadoNotificarAniversariantes {
  aniversariantes: number;
  responsaveisNotificados: number;
  turmasNotificadas: number;
}

function corpoResponsavel(nomes: string[]): string {
  if (nomes.length === 1) {
    return `Hoje é aniversário da ${nomes[0]}! 🎉`;
  }
  return `Hoje é aniversário de ${nomes.length} dos seus filhos: ${nomes.join(", ")}! 🎉`;
}

function corpoTurma(nomes: string[], turmaNome: string): string {
  if (nomes.length === 1) {
    return `Hoje é aniversário de ${nomes[0]} na Turma ${turmaNome}!`;
  }
  return `Hoje é aniversário de ${nomes.length} alunos da Turma ${turmaNome}!`;
}

const notificarResponsaveis = async (
  aniversariantes: ICrianca[],
): Promise<number> => {
  const nomesPorResponsavel = new Map<string, string[]>();
  for (const crianca of aniversariantes) {
    for (const usuarioId of usuarioIdsVinculados(crianca.responsaveis)) {
      acrescentarNoGrupo(nomesPorResponsavel, usuarioId, crianca.nome);
    }
  }

  await Promise.all(
    [...nomesPorResponsavel].map(([usuarioId, nomes]) =>
      enviarNotificacao([usuarioId], {
        titulo: "Aquarela Kids",
        corpo: corpoResponsavel(nomes),
        dados: { tipo: "aniversario", url: "/inicio" },
      }),
    ),
  );

  return nomesPorResponsavel.size;
};

const notificarTurmas = async (aniversariantes: ICrianca[]): Promise<number> => {
  const nomesPorTurma = new Map<string, string[]>();
  for (const crianca of aniversariantes) {
    if (!crianca.turmaId) continue;
    acrescentarNoGrupo(nomesPorTurma, String(crianca.turmaId), crianca.nome);
  }
  if (nomesPorTurma.size === 0) return 0;

  const turmas = await TurmaRepository.find(
    { _id: { $in: [...nomesPorTurma.keys()] } },
    { nome: 1, professorIds: 1 },
  );
  const professorPorId = indexarPorId(
    await ProfessorRepository.find(
      { _id: { $in: idsUnicos(turmas.flatMap((turma) => turma.professorIds)) } },
      { usuarioId: 1 },
    ),
  );

  const destinos = turmas
    .map((turma) => ({
      turma,
      usuarioIds: idsUnicos(
        turma.professorIds.map(
          (id) => professorPorId.get(String(id))?.usuarioId,
        ),
      ),
    }))
    .filter(({ usuarioIds }) => usuarioIds.length > 0);

  await Promise.all(
    destinos.map(({ turma, usuarioIds }) =>
      enviarNotificacao(usuarioIds, {
        titulo: "Aquarela Kids",
        corpo: corpoTurma(
          nomesPorTurma.get(String(turma._id)) ?? [],
          turma.nome,
        ),
        dados: { tipo: "aniversario", url: "/professor/turmas" },
      }),
    ),
  );

  return destinos.length;
};

const ehAnoBissexto = (ano: number): boolean =>
  (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;

const diasMesDoAniversario = (hoje: Date): string | { $in: string[] } => {
  const diaMes = diaMesDeData(hoje);
  return diaMes === "02-28" && !ehAnoBissexto(hoje.getUTCFullYear())
    ? { $in: ["02-28", "02-29"] }
    : diaMes;
};

export const notificarAniversariantesService =
  async (): Promise<IResultadoNotificarAniversariantes> => {
    const hoje = hojeMeiaNoiteBrasil();

    const aniversariantes = await CriancaRepository.find(
      {
        nascimentoDiaMes: diasMesDoAniversario(hoje),
        $or: [
          { ultimoAniversarioNotificadoEm: null },
          { ultimoAniversarioNotificadoEm: { $lt: hoje } },
        ],
      },
      { nome: 1, turmaId: 1, responsaveis: 1 },
    );

    if (aniversariantes.length === 0) {
      return {
        aniversariantes: 0,
        responsaveisNotificados: 0,
        turmasNotificadas: 0,
      };
    }

    const responsaveisNotificados =
      await notificarResponsaveis(aniversariantes);
    const turmasNotificadas = await notificarTurmas(aniversariantes);

    await CriancaRepository.updateMany(
      { _id: { $in: aniversariantes.map((crianca) => crianca._id) } },
      { $set: { ultimoAniversarioNotificadoEm: new Date() } },
    );

    return {
      aniversariantes: aniversariantes.length,
      responsaveisNotificados,
      turmasNotificadas,
    };
  };
