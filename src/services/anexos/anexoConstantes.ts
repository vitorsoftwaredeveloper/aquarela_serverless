import { EscopoAnexo, EXTENSAO_POR_TIPO, TipoAnexo } from "../../types/anexos";

export const ANEXO_TAMANHO_MAXIMO_BYTES = 10 * 1024 * 1024;

export const PREFIXO_POR_ESCOPO: Record<EscopoAnexo, string> = {
  mensagem: "mensagens",
  agenda: "agendas",
  mural: "eventos",
};

export const isTipoAnexoPermitido = (
  contentType: string,
): contentType is TipoAnexo =>
  Object.hasOwn(EXTENSAO_POR_TIPO, contentType);
