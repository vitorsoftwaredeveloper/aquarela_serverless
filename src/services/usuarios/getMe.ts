import { AuthClaims } from "../../types/auth";
import { IUsuario } from "../../types/usuarios";
import { buscarProfessorId, resolveRequester } from "../shared/requester";

export const getMeService = async (
  auth: AuthClaims,
): Promise<IUsuario & { professorId?: string }> => {
  const usuario = await resolveRequester(auth);
  if (usuario.papel !== "professor") return usuario;

  return { ...usuario, professorId: await buscarProfessorId(usuario) };
};
