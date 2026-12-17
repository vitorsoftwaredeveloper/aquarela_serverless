import { createCognitoUser, removeCognitoUser } from "../../libs/cognito";
import { Role } from "../../types/auth";
import { emailEmUsoError, isDuplicateKeyError } from "../../utils/errors";
import { assertEmailLivre, normalizarEmail } from "./verificarEmail";

export const provisionarConta = async <T>(
  emailInformado: string,
  papel: Role,
  gravarCadastro: (conta: { cognitoSub: string; email: string }) => Promise<T>,
): Promise<T & { senhaTemporaria: string }> => {
  const email = normalizarEmail(emailInformado);
  await assertEmailLivre(email);

  const { sub, temporaryPassword } = await createCognitoUser(email, papel);

  try {
    const cadastro = await gravarCadastro({ cognitoSub: sub, email });
    return { ...cadastro, senhaTemporaria: temporaryPassword };
  } catch (error) {
    await removeCognitoUser(email).catch((rollbackError) => {
      console.error("Failed to rollback Cognito user:", rollbackError);
    });
    throw isDuplicateKeyError(error) ? emailEmUsoError() : error;
  }
};
