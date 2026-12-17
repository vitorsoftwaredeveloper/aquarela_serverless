import { AuthClaims } from "../../types/auth";
import { IUsuario } from "../../types/usuarios";
import { UsuarioRepository } from "../../repositories/usuario.repository";
import { ProfessorRepository } from "../../repositories/professor.repository";
import { httpError, STATUS_CODE } from "../../utils/errors";

const CACHE_TTL_MS = 5 * 60 * 1000;

interface ICacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Cache em memória do container Lambda (warm start reaproveita). Evita 2
 * queries fixas (`usuarios` + `professores`) em toda invocação autenticada;
 * TTL curto porque papel/vínculo raramente muda no meio de uma sessão.
 */
const requesterCache = new Map<string, ICacheEntry<IUsuario>>();
const professorIdCache = new Map<string, ICacheEntry<string>>();

const getCached = <T>(
  cache: Map<string, ICacheEntry<T>>,
  key: string,
): T | undefined => {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt < Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return entry.value;
};

const setCached = <T>(
  cache: Map<string, ICacheEntry<T>>,
  key: string,
  value: T,
): void => {
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
};

export const resolveRequester = async (
  auth: AuthClaims,
): Promise<IUsuario> => {
  const cached = getCached(requesterCache, auth.sub);
  if (cached) return cached;

  const usuario = await UsuarioRepository.findOne({ cognitoSub: auth.sub });

  if (!usuario) {
    throw httpError(STATUS_CODE.FORBIDDEN, "FORBIDDEN", "Usuário sem acesso.");
  }

  setCached(requesterCache, auth.sub, usuario);
  return usuario;
};

export const buscarProfessorId = async (
  usuario: IUsuario,
): Promise<string | undefined> => {
  const usuarioId = String(usuario._id);
  const cached = getCached(professorIdCache, usuarioId);
  if (cached) return cached;

  const professor = await ProfessorRepository.findOne({
    usuarioId: usuario._id,
  });
  if (!professor) return undefined;

  const professorId = String(professor._id);
  setCached(professorIdCache, usuarioId, professorId);
  return professorId;
};

export const resolveProfessorId = async (usuario: IUsuario): Promise<string> => {
  const professorId = await buscarProfessorId(usuario);
  if (!professorId) {
    throw httpError(
      STATUS_CODE.FORBIDDEN,
      "FORBIDDEN",
      "Professor sem cadastro vinculado.",
    );
  }
  return professorId;
};
