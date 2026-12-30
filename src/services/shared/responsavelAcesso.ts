import { UsuarioRepository } from "../../repositories/usuario.repository";
import { createUsuarioService } from "../usuarios/createUsuario";
import {
  normalizarEmail,
  verificarEmailService,
} from "../usuarios/verificarEmail";
import { IAcessoResponsavelCriado, IResponsavel } from "../../types/criancas";
import { Role } from "../../types/auth";
import { IUsuario } from "../../types/usuarios";
import { isValidCpf, onlyDigits } from "../../utils/cpf";
import { emSequencia } from "../../utils/colecoes";
import { httpError, STATUS_CODE } from "../../utils/errors";
import { removerConta } from "./removerConta";

const NOME_PAPEL: Record<Role, string> = {
  admin: "administrador",
  coordenacao: "coordenador",
  professor: "professor",
  responsavel: "responsável",
};

type ResponsavelComEmail = IResponsavel & { email: string };

const temEmail = (
  responsavel: IResponsavel,
): responsavel is ResponsavelComEmail => !!responsavel.email;

const emailDeOutroPapelError = (responsavel: ResponsavelComEmail, papel?: Role) =>
  httpError(
    STATUS_CODE.CONFLICT,
    "EMAIL_IN_USE",
    papel
      ? `O e-mail ${normalizarEmail(responsavel.email)} já pertence a um ${NOME_PAPEL[papel]}. Use outro e-mail para o responsável "${responsavel.nome}".`
      : `O e-mail ${normalizarEmail(responsavel.email)} já está em uso. Use outro e-mail para o responsável "${responsavel.nome}".`,
    { email: normalizarEmail(responsavel.email) },
  );

export const assertCpfsResponsaveis = (responsaveis: IResponsavel[]): void => {
  const invalido = responsaveis.find(({ cpf }) => !isValidCpf(cpf));
  if (invalido) {
    throw httpError(
      STATUS_CODE.BAD_REQUEST,
      "INVALID_CPF",
      `CPF do responsável "${invalido.nome}" inválido.`,
    );
  }
};

const assertEmailsObrigatorios = (
  responsaveis: IResponsavel[],
  cadastrados: IResponsavel[],
): void => {
  const comConta = new Set(
    cadastrados
      .filter(({ usuarioId }) => usuarioId)
      .map(({ cpf }) => onlyDigits(cpf)),
  );
  const semEmail = responsaveis.find(
    (responsavel, indice) =>
      !temEmail(responsavel) &&
      (indice === 0 || comConta.has(onlyDigits(responsavel.cpf))),
  );
  if (semEmail) {
    throw httpError(
      STATUS_CODE.BAD_REQUEST,
      "EMAIL_OBRIGATORIO",
      `Informe o e-mail do responsável "${semEmail.nome}".`,
    );
  }
};

const assertEmailsResponsaveisUnicos = (
  responsaveis: ResponsavelComEmail[],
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

const usuarioIdPorCpf = (cadastrados: IResponsavel[]) =>
  new Map(
    cadastrados
      .filter(({ usuarioId, email }) => usuarioId || email)
      .map(({ cpf, usuarioId }) => [onlyDigits(cpf), usuarioId]),
  );

export const assertResponsaveisElegiveis = async (
  responsaveis: IResponsavel[],
  cadastrados: IResponsavel[],
): Promise<void> => {
  assertEmailsObrigatorios(responsaveis, cadastrados);
  const comEmail = responsaveis.filter(temEmail);
  assertEmailsResponsaveisUnicos(comEmail);

  const jaCadastrados = usuarioIdPorCpf(cadastrados);
  for (const responsavel of comEmail) {
    if (jaCadastrados.has(onlyDigits(responsavel.cpf))) continue;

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
  responsavel: ResponsavelComEmail,
): Promise<{ usuarioId: string; acessoCriado?: IAcessoResponsavelCriado }> => {
  const email = normalizarEmail(responsavel.email);

  const existente = await UsuarioRepository.findOne({ email });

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

type ContaCriada = Pick<IUsuario, "_id" | "email">;

const desfazerContas = async (contas: ContaCriada[]): Promise<void> => {
  for (const conta of contas) {
    await removerConta(conta).catch((error) => {
      console.error("falha ao desfazer conta de responsavel", {
        usuarioId: String(conta._id),
        error,
      });
    });
  }
};

export const gravarComAcessos = async (
  responsaveis: IResponsavel[] | undefined,
  cadastrados: IResponsavel[],
  gravar: (responsaveis?: IResponsavel[]) => Promise<void>,
): Promise<{
  responsaveis?: IResponsavel[];
  acessosCriados: IAcessoResponsavelCriado[];
}> => {
  const jaCadastrados = usuarioIdPorCpf(cadastrados);
  const acessosCriados: IAcessoResponsavelCriado[] = [];
  const contasCriadas: ContaCriada[] = [];

  const vincular = async (responsavel: IResponsavel): Promise<IResponsavel> => {
    const cpf = onlyDigits(responsavel.cpf);
    if (jaCadastrados.has(cpf)) {
      return { ...responsavel, usuarioId: jaCadastrados.get(cpf) };
    }
    if (!temEmail(responsavel)) {
      return { ...responsavel, usuarioId: undefined };
    }

    const { usuarioId, acessoCriado } =
      await ensureResponsavelUsuario(responsavel);
    if (acessoCriado) {
      acessosCriados.push(acessoCriado);
      contasCriadas.push({ _id: usuarioId, email: acessoCriado.email });
    }
    return { ...responsavel, usuarioId };
  };

  try {
    const vinculados =
      responsaveis && (await emSequencia(responsaveis, vincular));
    await gravar(vinculados);
    return { responsaveis: vinculados, acessosCriados };
  } catch (error) {
    await desfazerContas(contasCriadas);
    throw error;
  }
};
