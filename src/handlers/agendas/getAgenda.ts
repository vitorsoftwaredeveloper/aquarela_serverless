import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireQuery } from "../../middlewares/validate";
import { requireRole } from "../../middlewares/roleGuard";
import { getAgendaService } from "../../services/agendas/getAgenda";
import { resolveRequester } from "../../services/shared/requester";
import { sendSuccessResponse } from "../../utils/http";

export const execute = withErrorHandling(
  requireRole(
    "professor",
    "responsavel",
  )(async (event, auth): Promise<APIGatewayProxyResult> => {
    const requester = await resolveRequester(auth);
    const query = requireQuery(
      event.queryStringParameters,
      "criancaId",
      "data",
    );

    const agenda = await getAgendaService(
      requester,
      query.criancaId,
      query.data,
    );

    return sendSuccessResponse(agenda);
  }),
);
