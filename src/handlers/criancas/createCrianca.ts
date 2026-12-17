import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireRole } from "../../middlewares/roleGuard";
import { validateBody } from "../../middlewares/validate";
import { createCriancaSchema } from "../../schemas/criancas/createCrianca.schema";
import { createCriancaService } from "../../services/criancas/createCrianca";
import { resolveRequester } from "../../services/shared/requester";
import { sendSuccessResponse } from "../../utils/http";
import { STATUS_CODE } from "../../utils/errors";

export const execute = withErrorHandling(
  requireRole("admin", "coordenacao")(async (event, auth): Promise<APIGatewayProxyResult> => {
    const requester = await resolveRequester(auth);
    const payload = validateBody(createCriancaSchema, event.body);

    const result = await createCriancaService(requester, payload);

    return sendSuccessResponse(result, STATUS_CODE.CREATED);
  }),
);
