import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireRole } from "../../middlewares/roleGuard";
import { validateBody } from "../../middlewares/validate";
import { updatePlanoAulaSchema } from "../../schemas/planosAula/updatePlanoAula.schema";
import { updatePlanoAulaService } from "../../services/planosAula/updatePlanoAula";
import { resolveRequester } from "../../services/shared/requester";
import { sendSuccessResponse } from "../../utils/http";

export const execute = withErrorHandling(
  requireRole(
    "admin",
    "coordenacao",
    "professor",
  )(async (event, auth): Promise<APIGatewayProxyResult> => {
    const requester = await resolveRequester(auth);
    const payload = validateBody(updatePlanoAulaSchema, event.body);

    const planoAula = await updatePlanoAulaService(
      requester,
      event.pathParameters.id,
      payload,
    );

    return sendSuccessResponse(planoAula);
  }),
);
