import { APIGatewayProxyResult } from "aws-lambda";
import { withErrorHandling } from "../../middlewares/errorHandler";
import { requireRole } from "../../middlewares/roleGuard";
import { buscarUsuario } from "../../services/usuarios/buscarUsuario";
import { sendSuccessResponse } from "../../utils/http";

export const execute = withErrorHandling(
  requireRole("admin")(async (event): Promise<APIGatewayProxyResult> => {
    const usuario = await buscarUsuario(event.pathParameters.id);
    return sendSuccessResponse(usuario);
  }),
);
