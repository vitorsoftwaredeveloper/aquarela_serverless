import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireRole } from "../../middlewares/roleGuard";
import { listCriancasDaTurmaService } from "../../services/turmas/listCriancasDaTurma";
import { resolveRequester } from "../../services/shared/requester";
import { sendSuccessResponse } from "../../utils/http";

export const execute = withErrorHandling(
  requireRole("admin", "coordenacao", "professor")(async (event, auth): Promise<APIGatewayProxyResult> => {
    const requester = await resolveRequester(auth);
    const criancas = await listCriancasDaTurmaService(
      requester,
      event.pathParameters.id,
    );
    return sendSuccessResponse(criancas);
  }),
);
