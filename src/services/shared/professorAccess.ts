import { isGestao } from "../../types/auth";
import { IProfessor } from "../../types/professores";
import { IUsuario } from "../../types/usuarios";
import { httpError, STATUS_CODE } from "../../utils/errors";
import { assertSemCamposExclusivos } from "./camposExclusivos";

/**
 * `email` fica de fora do próprio professor: é o username no Cognito e o
 * vínculo com o `usuarios` criado pelo admin, então só admin altera.
 */
const CAMPOS_EXCLUSIVOS_ADMIN = ["email"] as const;

export const assertDonoDoProfessor = (
  professor: IProfessor,
  requester: IUsuario,
): void => {
  if (String(professor.usuarioId) !== String(requester._id)) {
    throw httpError(
      STATUS_CODE.FORBIDDEN,
      "FORBIDDEN",
      "Acesso permitido apenas ao próprio cadastro.",
    );
  }
};

export const assertPodeEditarProfessor = (
  requester: IUsuario,
  professor: IProfessor,
  payload: Partial<Record<(typeof CAMPOS_EXCLUSIVOS_ADMIN)[number], unknown>>,
): void => {
  if (isGestao(requester.papel)) return;

  assertDonoDoProfessor(professor, requester);
  assertSemCamposExclusivos(payload, CAMPOS_EXCLUSIVOS_ADMIN);
};
