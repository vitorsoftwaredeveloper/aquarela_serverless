import { httpError, STATUS_CODE } from "./errors";

const OFFSET_BRASIL_MS = 3 * 60 * 60 * 1000;

export const hojeMeiaNoiteBrasil = (): Date => {
  const localBrasil = new Date(Date.now() - OFFSET_BRASIL_MS);
  return new Date(
    Date.UTC(
      localBrasil.getUTCFullYear(),
      localBrasil.getUTCMonth(),
      localBrasil.getUTCDate(),
    ),
  );
};

export const inicioMesCalendario = (ano: number, mesUmBased: number): Date =>
  new Date(Date.UTC(ano, mesUmBased - 1, 1));

export const inicioMesBrasil = (ano: number, mesUmBased: number): Date =>
  new Date(Date.UTC(ano, mesUmBased - 1, 1, 3, 0, 0));

/**
 * Meia-noite GMT-3 de `dias` dias depois da data de calendário informada.
 * `Date.UTC` normaliza sozinho a virada de mês e de ano, então `dias` pode
 * ser qualquer inteiro.
 */
export const somarDiasBrasil = (data: Date, dias: number): Date =>
  new Date(
    Date.UTC(
      data.getUTCFullYear(),
      data.getUTCMonth(),
      data.getUTCDate() + dias,
      3,
      0,
      0,
    ),
  );

export const diaMesDeData = (data: Date): string => {
  const mes = String(data.getUTCMonth() + 1).padStart(2, "0");
  const dia = String(data.getUTCDate()).padStart(2, "0");
  return `${mes}-${dia}`;
};

export const TIMEZONE_BRASIL = "America/Sao_Paulo";

const dataDoFiltro = (valor: string): Date => {
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) {
    throw httpError(
      STATUS_CODE.BAD_REQUEST,
      "DATA_INVALIDA",
      `Data inválida: ${valor}.`,
    );
  }
  return data;
};

export const filtroPeriodo = (
  campo: string,
  { de, ate }: { de?: string; ate?: string },
): Record<string, { $gte?: Date; $lte?: Date }> =>
  de || ate
    ? {
        [campo]: {
          ...(de && { $gte: dataDoFiltro(de) }),
          ...(ate && { $lte: dataDoFiltro(ate) }),
        },
      }
    : {};
