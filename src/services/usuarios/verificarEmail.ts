import { UsuarioRepository } from "../../repositories/usuario.repository";
import { cognitoUserExists } from "../../libs/cognito";
import { ContextoEmail, IVerificacaoEmail } from "../../types/usuarios";
import { emailEmUsoError } from "../../utils/errors";

export const normalizarEmail = (email: string): string =>
  email.trim().toLowerCase();

export const verificarEmailService = async (
  email: string,
  contexto: ContextoEmail,
): Promise<IVerificacaoEmail> => {
  const emailNormalizado = normalizarEmail(email);

  const usuario = await UsuarioRepository.findOne({
    email: emailNormalizado,
  });

  if (usuario) {
    const status =
      contexto === "responsavel" && usuario.papel === "responsavel"
        ? "RESPONSAVEL_EXISTENTE"
        : "EM_USO";
    return { status, papel: usuario.papel, nome: usuario.nome };
  }

  if (await cognitoUserExists(emailNormalizado)) {
    return { status: "EM_USO" };
  }

  return { status: "LIVRE" };
};

export const assertEmailLivre = async (email: string): Promise<void> => {
  const { status } = await verificarEmailService(email, "usuario");
  if (status !== "LIVRE") {
    throw emailEmUsoError();
  }
};
