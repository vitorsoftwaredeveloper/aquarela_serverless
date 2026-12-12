export const PASSWORD_RESET_SUBJECT = "Crie uma nova senha na Aquarela Kids";
export const PASSWORD_RESET_PATH = "/redefinir-senha";
const LINK_VALIDITY = "1 hora";

const INK = "#1f2933";
const INK_SOFT = "#4b5563";
const INK_DIM = "#6b7280";
const NAVY = "#331a5c";
const PURPLE = "#6d45c4";
const PAGE = "#f3ecfb";
const PAPER = "#ffffff";
const PAPER_EDGE = "#e0d3f6";
const MARGIN = "#f0b3a3";
const HANDWRITING = "Caveat, 'Segoe Print', 'Bradley Hand', cursive";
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

export const buildPasswordResetLink = ({
  sub,
  codeParameter,
  frontendUrl,
}: Pick<PasswordResetEmailInput, "sub" | "codeParameter" | "frontendUrl">): string =>
  `${frontendUrl.replace(/\/+$/, "")}${PASSWORD_RESET_PATH}#u=${encodeURIComponent(sub)}&c=${codeParameter}`;

export const buildPasswordResetEmail = (
  input: PasswordResetEmailInput,
): PasswordResetEmail => {
  const link = buildPasswordResetLink(input);
  const safeLink = escapeHtml(link);
  const name = firstName(input.nome);
  const greeting = name ? `Oi, ${escapeHtml(name)}!` : "Oi!";
  const safeEmail = escapeHtml(input.email.trim().toLowerCase());
  const preheader = `O link vale por ${LINK_VALIDITY}. Se não foi você, sua senha continua a mesma.`;

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${PASSWORD_RESET_SUBJECT}</title>
<link href="https://fonts.googleapis.com/css2?family=Caveat:wght@600&family=Inter:wght@400;600&family=Poppins:wght@600&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:${PAGE};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAGE};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
<tr><td style="padding:0 4px 14px;font-family:${HEADING};font-weight:600;font-size:20px;color:${PURPLE};">Aquarela <span style="color:#2e9e7b;">Kids</span></td></tr>
<tr><td style="background:${PAPER};border:1px solid ${PAPER_EDGE};border-radius:6px 22px 22px 22px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr>
<td width="28" style="width:28px;border-right:1px solid ${MARGIN};"></td>
<td style="padding:26px 28px 28px 22px;font-family:${BODY};color:${INK};">
<p style="margin:0 0 10px;font-family:${HANDWRITING};font-weight:600;font-size:34px;line-height:1.1;color:${NAVY};">${greeting}</p>
<p style="margin:0 0 8px;font-size:16px;line-height:24px;color:${INK}">Recebemos um pedido para trocar a senha da sua conta na Aquarela Kids.</p>
<p style="margin:0 0 22px;font-size:16px;line-height:24px;color:${INK}">Toque no botão para escolher uma senha nova.</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="background:${PURPLE};border-radius:14px;">
<a href="${safeLink}" style="display:inline-block;padding:14px 26px;font-family:${BODY};font-weight:600;font-size:16px;color:#ffffff;text-decoration:none;">Escolher senha nova</a>
</td></tr></table>
<p style="margin:22px 0 0;font-size:14px;line-height:21px;color:${INK_SOFT};">O link vale por ${LINK_VALIDITY}. Se não foi você quem pediu, é só ignorar este recado: sua senha atual continua a mesma.</p>
<p style="margin:18px 0 0;font-family:${HANDWRITING};font-weight:600;font-size:24px;color:${PURPLE};text-align:right;">Equipe Aquarela Kids</p>
</td>
</tr>
</table>
</td></tr>
<tr><td style="padding:18px 6px 0;font-family:${BODY};font-size:12px;line-height:18px;color:${INK_DIM};">
Se o botão não abrir, copie este endereço no navegador:<br>
<a href="${safeLink}" style="color:${PURPLE};word-break:break-all;">${safeLink}</a>
</td></tr>
<tr><td style="padding:14px 6px 0;font-family:${BODY};font-size:12px;line-height:18px;color:${INK_DIM};">
Este e-mail foi enviado para ${safeEmail} porque alguém pediu a recuperação de senha na Aquarela Kids.
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  return { subject: PASSWORD_RESET_SUBJECT, link, html };
};
