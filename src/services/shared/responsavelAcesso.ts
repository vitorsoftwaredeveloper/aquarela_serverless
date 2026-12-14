import { UsuarioRepository } from "../../repositories/usuario.repository";
import { createUsuarioService } from "../usuarios/createUsuario";
import {
  normalizarEmail,
  verificarEmailService,
} from "../usuarios/verificarEmail";
import { IAcessoResponsavelCriado, IResponsavel } from "../../types/criancas";
import { IUsuario } from "../../types/usuarios";
import { Role } from "../../types/auth";
import { httpError, STATUS_CODE } from "../../utils/errors";

const NOME_PAPEL: Record<Role, string> = {
  admin: "administrador",
  coordenacao: "coordenador",
  professor: "professor",
  responsavel: "responsável",
};

const emailDeOutroPapelError = (
  responsavel: IResponsavel,
  papel?: Role,
) =>
  httpError(
    STATUS_CODE.CONFLICT,
    "EMAIL_IN_USE",
    papel
      ? `O e-mail ${normalizarEmail(responsavel.email)} já pertence a um ${NOME_PAPEL[papel]}. Use outro e-mail para o responsável "${responsavel.nome}".`
      : `O e-mail ${normalizarEmail(responsavel.email)} já está em uso. Use outro e-mail para o responsável "${responsavel.nome}".`,
    { email: normalizarEmail(responsavel.email) },
  );

export const assertEmailsResponsaveisUnicos = (
  responsaveis: IResponsavel[],
): void => {
  const vistos = new Set<string>();
  for (const responsavel of responsaveis) {
    const email = normalizarEmail(responsavel.email);
    if (vistos.has(email)) {
      throw httpError(
        STATUS_CODE.BAD_REQUEST,
        "EMAIL_DUPLICADO",
        `O e-mail ${email} foi informado para mais de um responsável.`,
        { email },
      );
    }
    vistos.add(email);
  }
};

export const assertResponsaveisElegiveis = async (
  responsaveis: IResponsavel[],
): Promise<void> => {
  assertEmailsResponsaveisUnicos(responsaveis);

  for (const responsavel of responsaveis) {
    const { status, papel } = await verificarEmailService(
      responsavel.email,
      "responsavel",
    );
    if (status === "EM_USO") {
      throw emailDeOutroPapelError(responsavel, papel);
    }
  }
};

export const ensureResponsavelUsuario = async (
  responsavel: IResponsavel,
): Promise<{ usuarioId: string; acessoCriado?: IAcessoResponsavelCriado }> => {
  const email = normalizarEmail(responsavel.email);

  const existente = (await UsuarioRepository.findOne({
    email,
  })) as IUsuario | null;

  if (existente) {
    if (existente.papel !== "responsavel") {
      throw emailDeOutroPapelError(responsavel, existente.papel);
    }
    return { usuarioId: existente._id };
  }

  const criado = await createUsuarioService({
    nome: responsavel.nome,
    email,
    papel: "responsavel",
    telefone: responsavel.telefone,
  });

  return {
    usuarioId: criado._id,
    acessoCriado: {
      nome: criado.nome,
      email: criado.email,
      senhaTemporaria: criado.senhaTemporaria,
    },
  };
};
