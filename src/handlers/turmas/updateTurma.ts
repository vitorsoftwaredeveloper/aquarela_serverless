import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireRole } from "../../middlewares/roleGuard";
import { validateBody } from "../../middlewares/validate";
import { updateTurmaSchema } from "../../schemas/turmas/updateTurma.schema";
import { updateTurmaService } from "../../services/turmas/updateTurma";
import { sendSuccessResponse } from "../../utils/http";

export const execute = withErrorHandling(
  requireRole("admin", "coordenacao")(async (event): Promise<APIGatewayProxyResult> => {
    const payload = validateBody(updateTurmaSchema, event.body);

    const turma = await updateTurmaService(event.pathParameters.id, payload);

    return sendSuccessResponse(turma);
  }),
);
