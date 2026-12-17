import { CriancaRepository } from "../../repositories/crianca.repository";
import { IUsuario } from "../../types/usuarios";
import { removerArquivo } from "../shared/arquivos";
import { appendAuditoria } from "../shared/auditoriaCrianca";
import { buscarCrianca } from "../shared/criancaAccess";

export const removeFotoCriancaService = async (
  requester: IUsuario,
  criancaId: string,
): Promise<void> => {
  const crianca = await buscarCrianca(criancaId);

  if (!crianca.foto) return;

  await CriancaRepository.updateOne(
    { _id: criancaId },
    {
      $unset: { foto: "" },
      $set: { auditoria: appendAuditoria(crianca, requester._id, ["foto"]) },
    },
  );

  await removerArquivo(crianca.foto);
};
