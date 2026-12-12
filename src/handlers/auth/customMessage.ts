import { Context, CustomMessageTriggerEvent } from "aws-lambda";
import { customMessageService } from "../../services/auth/customMessage";

export const execute = async (
  event: CustomMessageTriggerEvent,
  context: Context,
): Promise<CustomMessageTriggerEvent> => {
  context.callbackWaitsForEmptyEventLoop = false;
  return customMessageService(event);
};
