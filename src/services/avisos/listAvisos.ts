import { AvisoRepository } from "../../repositories/aviso.repository";
import { isGestao } from "../../types/auth";
import { IAviso } from "../../types/avisos";
import { IUsuario } from "../../types/usuarios";
import { filtroTurmasVisiveis } from "../shared/turmaAccess";

export const listAvisosService = async (
  requester: IUsuario,
): Promise<IAviso[]> =>
  AvisoRepository.find(
    isGestao(requester.papel) ? {} : await filtroTurmasVisiveis(requester),
    null,
    { sort: { createdAt: -1 } },
  );
