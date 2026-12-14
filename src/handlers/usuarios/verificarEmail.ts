import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireRole } from "../../middlewares/roleGuard";
import { parseRequestBody, validateBody } from "../../middlewares/validate";
import { verificarEmailSchema } from "../../schemas/usuarios/verificarEmail.schema";
import { verificarEmailService } from "../../services/usuarios/verificarEmail";
import { sendSuccessResponse } from "../../utils/http";

export const execute = withErrorHandling(
  requireRole("admin", "coordenacao", "coordenacao")(async (event): Promise<APIGatewayProxyResult> => {
    const payload = validateBody(
      verificarEmailSchema,
      parseRequestBody(event.body),
    );

    const resultado = await verificarEmailService(
      payload.email,
      payload.contexto,
    );

    return sendSuccessResponse(resultado);
  }),
);
