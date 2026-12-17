import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireRole } from "../../middlewares/roleGuard";
import { validateBody } from "../../middlewares/validate";
import { createTurmaSchema } from "../../schemas/turmas/createTurma.schema";
import { createTurmaService } from "../../services/turmas/createTurma";
import { sendSuccessResponse } from "../../utils/http";
import { STATUS_CODE } from "../../utils/errors";

export const execute = withErrorHandling(
  requireRole("admin", "coordenacao")(async (event): Promise<APIGatewayProxyResult> => {
    const payload = validateBody(createTurmaSchema, event.body);

    const turma = await createTurmaService(payload);

    return sendSuccessResponse(turma, STATUS_CODE.CREATED);
  }),
);
