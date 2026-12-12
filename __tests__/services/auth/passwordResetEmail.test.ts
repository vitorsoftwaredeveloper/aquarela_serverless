import {
  buildPasswordResetEmail,
  buildPasswordResetLink,
  firstName,
  PASSWORD_RESET_SUBJECT,
} from "../../../src/services/auth/passwordResetEmail";

const SUB = "64084498-3001-70d4-3040-714154ea0221";

const baseInput = {
  sub: SUB,
  email: "Ana.Souza@Email.com",
  codeParameter: "{####}",
  frontendUrl: "https://app.aquarela.com/",
};

describe("passwordResetEmail", () => {
  it("monta o link com sub e código no fragmento, sem e-mail", () => {
    const link = buildPasswordResetLink(baseInput);
    expect(link).toBe(
      `https://app.aquarela.com/redefinir-senha#u=${SUB}&c={####}`,
    );
    expect(link).not.toContain("email");
    expect(link).not.toContain("?");
  });

  it("mantém o placeholder do código para o Cognito substituir", () => {
    const { html } = buildPasswordResetEmail(baseInput);
    expect(html).toContain("{####}");
  });

  it("cumprimenta pelo primeiro nome", () => {
    const { html } = buildPasswordResetEmail({
      ...baseInput,
      nome: "  Ana Clara Souza ",
    });
    expect(html).toContain("Oi, Ana.");
  });

  it("usa cumprimento neutro sem nome", () => {
    const { html } = buildPasswordResetEmail({ ...baseInput, nome: null });
    expect(html).toContain("Oi. Recebemos");
  });

  it("escapa HTML do nome e do e-mail", () => {
    const { html } = buildPasswordResetEmail({
      ...baseInput,
      nome: "<script>x</script>",
      email: "a\"<b>@x.com",
    });
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("a&quot;&lt;b&gt;@x.com");
  });

  it("devolve assunto fixo e cabe no limite de 20 mil caracteres do Cognito", () => {
    const email = buildPasswordResetEmail({ ...baseInput, nome: "Ana" });
    expect(email.subject).toBe(PASSWORD_RESET_SUBJECT);
    expect(email.html.length).toBeLessThan(20000);
  });

  it("carrega o logo público do front", () => {
    const { html } = buildPasswordResetEmail(baseInput);
    expect(html).toContain(
      'src="https://app.aquarela.com/email/aquarela-logo.png"',
    );
  });

  it("extrai primeiro nome", () => {
    expect(firstName("Maria  José")).toBe("Maria");
    expect(firstName("   ")).toBeNull();
    expect(firstName(undefined)).toBeNull();
  });
});
