import { CustomMessageTriggerEvent } from "aws-lambda";
import { UsuarioRepository } from "../../repositories/usuario.repository";
import { buildPasswordResetEmail } from "./passwordResetEmail";

const FORGOT_PASSWORD_TRIGGER = "CustomMessage_ForgotPassword";
export const NAME_LOOKUP_TIMEOUT_MS = 2500;

const lookupNome = async (sub: string): Promise<string | null> => {
  const usuario = (await UsuarioRepository.findOne(
    { cognitoSub: sub },
    { nome: 1 },
  )) as { nome?: string } | null;
  return usuario?.nome ?? null;
};

const resolveNome = async (sub: string): Promise<string | null> => {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), NAME_LOOKUP_TIMEOUT_MS);
  });

  try {
    return await Promise.race([
      lookupNome(sub).catch((err) => {
        console.error("customMessage: falha ao buscar nome", {
          message: (err as Error)?.message,
        });
        return null;
      }),
      timeout,
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

export const customMessageService = async (
  event: CustomMessageTriggerEvent,
): Promise<CustomMessageTriggerEvent> => {
  if (event.triggerSource !== FORGOT_PASSWORD_TRIGGER) return event;

  const { sub, email } = event.request.userAttributes;
  const frontendUrl = process.env.FRONTEND_URL;

  if (!sub || !email || !frontendUrl) {
    console.error("customMessage: e-mail padrão do Cognito mantido", {
      temSub: !!sub,
      temEmail: !!email,
      temFrontendUrl: !!frontendUrl,
    });
    return event;
  }

  const nome = await resolveNome(sub);
  const message = buildPasswordResetEmail({
    sub,
    email,
    nome,
    codeParameter: event.request.codeParameter,
    frontendUrl,
  });

  event.response.emailSubject = message.subject;
  event.response.emailMessage = message.html;
  return event;
};
