import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireQuery } from "../../middlewares/validate";
import { requireRole } from "../../middlewares/roleGuard";
import { getFrequenciaAgendaService } from "../../services/agendas/getFrequenciaAgenda";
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
      "de",
      "ate",
    );

    const frequencia = await getFrequenciaAgendaService(
      requester,
      query.criancaId,
      query.de,
      query.ate,
    );

    return sendSuccessResponse(frequencia);
  }),
);
