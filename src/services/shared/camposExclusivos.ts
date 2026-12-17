import { httpError, STATUS_CODE } from "../../utils/errors";

export const assertSemCamposExclusivos = <T extends object>(
  payload: T,
  exclusivos: readonly (keyof T & string)[],
): void => {
  const bloqueados = exclusivos.filter((campo) => payload[campo] !== undefined);
  if (bloqueados.length === 0) return;

  throw httpError(
    STATUS_CODE.FORBIDDEN,
    "FORBIDDEN",
    `Apenas a administração pode alterar: ${bloqueados.join(", ")}.`,
  );
};
