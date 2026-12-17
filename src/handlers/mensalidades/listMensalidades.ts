import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireQuery } from "../../middlewares/validate";
import { requireRole } from "../../middlewares/roleGuard";
import { listMensalidadesService } from "../../services/mensalidades/listMensalidades";
import { resolveRequester } from "../../services/shared/requester";
import { sendSuccessResponse } from "../../utils/http";

export const execute = withErrorHandling(
  requireRole(
    "admin",
    "responsavel",
  )(async (event, auth): Promise<APIGatewayProxyResult> => {
    const requester = await resolveRequester(auth);
    const query = requireQuery(event.queryStringParameters, "criancaId");

    const mensalidades = await listMensalidadesService(
      requester,
      query.criancaId,
      query.ano ? Number(query.ano) : undefined,
    );

    return sendSuccessResponse(mensalidades);
  }),
);
