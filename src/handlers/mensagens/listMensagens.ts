import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireQuery } from "../../middlewares/validate";
import { requireRole } from "../../middlewares/roleGuard";
import { listMensagensService } from "../../services/mensagens/listMensagens";
import { resolveRequester } from "../../services/shared/requester";
import { sendSuccessResponse } from "../../utils/http";

export const execute = withErrorHandling(
  requireRole(
    "admin",
    "coordenacao",
    "professor",
    "responsavel",
  )(async (event, auth): Promise<APIGatewayProxyResult> => {
    const requester = await resolveRequester(auth);
    const query = requireQuery(event.queryStringParameters, "criancaId");

    const mensagens = await listMensagensService(requester, {
      criancaId: query.criancaId,
      limit: query.limit ? Number(query.limit) : undefined,
      antesDe: query.antesDe,
      desde: query.desde,
    });

    return sendSuccessResponse(mensagens);
  }),
);
