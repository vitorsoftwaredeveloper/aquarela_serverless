import { CriancaRepository } from "../../repositories/crianca.repository";
import { ICrianca } from "../../types/criancas";
import { hojeMeiaNoiteBrasil } from "../../utils/date";
import { criarMensalidadeSeNaoExiste } from "./criarMensalidadeSeNaoExiste";

const DEZEMBRO = 12;

const mesesEntre = (inicio: number, fim: number): number[] =>
  Array.from({ length: fim - inicio + 1 }, (_, indice) => inicio + indice);

export interface IGerarMensalidadesResult {
  geradas: number;
  ignoradas: number;
}

const gerarMensalidades = async (
  criancas: Pick<ICrianca, "_id" | "financeiro">[],
  ano: number,
  meses: number[],
): Promise<IGerarMensalidadesResult> => {
  const resultado = { geradas: 0, ignoradas: 0 };

  for (const crianca of criancas) {
    for (const mes of meses) {
      const criada = await criarMensalidadeSeNaoExiste(
        crianca._id,
        crianca.financeiro,
        ano,
        mes,
      );
      resultado[criada ? "geradas" : "ignoradas"] += 1;
    }
  }

  return resultado;
};

export const gerarMensalidadesDoMesService = async (
  ano: number,
  mes: number,
): Promise<IGerarMensalidadesResult> =>
  gerarMensalidades(await CriancaRepository.find({}), ano, [mes]);

export const gerarMensalidadesAnoService = async (
  ano: number,
): Promise<IGerarMensalidadesResult> =>
  gerarMensalidades(
    await CriancaRepository.find({}),
    ano,
    mesesEntre(1, DEZEMBRO),
  );

export const gerarMensalidadesIniciais = async (
  crianca: Pick<ICrianca, "_id" | "financeiro">,
): Promise<void> => {
  const hoje = hojeMeiaNoiteBrasil();
  await gerarMensalidades(
    [crianca],
    hoje.getUTCFullYear(),
    mesesEntre(hoje.getUTCMonth() + 1, DEZEMBRO),
  );
};
