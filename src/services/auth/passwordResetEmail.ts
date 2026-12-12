export const PASSWORD_RESET_SUBJECT = "Crie uma nova senha na Aquarela Kids";
export const PASSWORD_RESET_PATH = "/redefinir-senha";
export const EMAIL_LOGO_PATH = "/email/aquarela-logo.png";
const LINK_VALIDITY = "1 hora";

const INK = "#1f2933";
const INK_SOFT = "#4b5563";
const INK_DIM = "#6b7280";
const PURPLE = "#6d45c4";
const SCREEN = "#fcfbf8";
const CARD_EDGE = "#ece6f5";
const HEADER = "#efe6fb";
const HEADER_INK = "#6b5a8c";
const FOOTER_BAND = "#f6f8fa";
const BODY = "Inter, 'Segoe UI', Helvetica, Arial, sans-serif";
const HEADING = "Poppins, 'Segoe UI', Helvetica, Arial, sans-serif";

export interface PasswordResetEmailInput {
  sub: string;
  email: string;
  codeParameter: string;
  frontendUrl: string;
  nome?: string | null;
}

export interface PasswordResetEmail {
  subject: string;
  link: string;
  html: string;
}

export const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const firstName = (nome?: string | null): string | null => {
  const first = nome?.trim().split(/\s+/)[0];
  return first ? first : null;
};

const trimUrl = (url: string): string => url.replace(/\/+$/, "");

export const buildPasswordResetLink = ({
  sub,
  codeParameter,
  frontendUrl,
}: Pick<PasswordResetEmailInput, "sub" | "codeParameter" | "frontendUrl">): string =>
  `${trimUrl(frontendUrl)}${PASSWORD_RESET_PATH}#u=${encodeURIComponent(sub)}&c=${codeParameter}`;

export const buildPasswordResetEmail = (
  input: PasswordResetEmailInput,
): PasswordResetEmail => {
  const link = buildPasswordResetLink(input);
  const safeLink = escapeHtml(link);
  const safeLogo = escapeHtml(`${trimUrl(input.frontendUrl)}${EMAIL_LOGO_PATH}`);
  const name = firstName(input.nome);
  const greeting = name ? `Oi, ${escapeHtml(name)}.` : "Oi.";
  const safeEmail = escapeHtml(input.email.trim().toLowerCase());
  const preheader = `O link vale por ${LINK_VALIDITY}. Se não foi você, sua senha continua a mesma.`;

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${PASSWORD_RESET_SUBJECT}</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Poppins:wght@600&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:${SCREEN};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${SCREEN};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid ${CARD_EDGE};border-radius:20px;overflow:hidden;">
<tr><td align="center" style="background:${HEADER};padding:28px 24px 22px;">
<img src="${safeLogo}" width="180" alt="Aquarela Kids" style="display:block;width:180px;max-width:100%;height:auto;border:0;">
<p style="margin:10px 0 0;font-family:${BODY};font-size:13px;line-height:19px;color:${HEADER_INK};">A agenda diária do seu filho,<br>do jeitinho que ele merece.</p>
</td></tr>
<tr><td align="center" style="padding:30px 28px 26px;font-family:${BODY};color:${INK};">
<h1 style="margin:0;font-family:${HEADING};font-weight:600;font-size:22px;line-height:28px;color:${INK};">Vamos criar sua nova senha</h1>
<p style="margin:12px 0 24px;font-size:16px;line-height:24px;color:${INK_SOFT};">${greeting} Recebemos um pedido para trocar a senha da sua conta na Aquarela Kids.</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="background:${PURPLE};border-radius:12px;">
<a href="${safeLink}" style="display:inline-block;padding:14px 32px;font-family:${HEADING};font-weight:600;font-size:16px;color:#ffffff;text-decoration:none;">Criar nova senha</a>
</td></tr></table>
<p style="margin:20px 0 0;font-size:13px;line-height:19px;color:${INK_DIM};">O link vale por ${LINK_VALIDITY} e funciona uma vez só.</p>
</td></tr>
<tr><td style="background:${FOOTER_BAND};padding:16px 28px;font-family:${BODY};font-size:13px;line-height:19px;color:${INK_SOFT};">
Não pediu? Sua senha atual continua a mesma. Pode ignorar este e&#8209;mail.
</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;">
<tr><td style="padding:18px 8px 0;font-family:${BODY};font-size:12px;line-height:18px;color:${INK_DIM};">
Se o botão não abrir, copie este endereço no navegador:<br>
<a href="${safeLink}" style="color:${PURPLE};word-break:break-all;">${safeLink}</a>
</td></tr>
<tr><td style="padding:14px 8px 0;font-family:${BODY};font-size:12px;line-height:18px;color:${INK_DIM};">
Este e-mail foi enviado para ${safeEmail} porque alguém pediu a recuperação de senha na Aquarela Kids.
</td></tr>
<tr><td align="center" style="padding:18px 8px 0;font-family:${BODY};font-size:12px;line-height:18px;color:${INK_DIM};">
Aquarela Kids · berçário e hotelzinho
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { subject: PASSWORD_RESET_SUBJECT, link, html };
};
