import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireQuery } from "../../middlewares/validate";
import { requireRole } from "../../middlewares/roleGuard";
import { getHistoricoAgendaService } from "../../services/agendas/getHistoricoAgenda";
import { resolveRequester } from "../../services/shared/requester";
import { sendSuccessResponse } from "../../utils/http";

export const execute = withErrorHandling(
  requireRole(
    "professor",
    "responsavel",
  )(async (event, auth): Promise<APIGatewayProxyResult> => {
    const requester = await resolveRequester(auth);
    const query = requireQuery(event.queryStringParameters, "criancaId");

    const historico = await getHistoricoAgendaService(
      requester,
      query.criancaId,
      { de: query.de, ate: query.ate },
    );

    return sendSuccessResponse(historico);
  }),
);
