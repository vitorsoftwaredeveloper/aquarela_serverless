import { readdirSync, readFileSync, statSync } from "fs";
import { join, relative } from "path";
import { requireRole } from "../../src/middlewares/roleGuard";
import { parseGroupsClaim } from "../../src/middlewares/auth";
import { isGestao } from "../../src/types/auth";
import {
  assertMutacaoResponsaveis,
  assertPodeEditarCrianca,
} from "../../src/services/shared/criancaAccess";
import { assertPodeEditarProfessor } from "../../src/services/shared/professorAccess";

const HANDLERS_DIR = join(__dirname, "../../src/handlers");

const listarHandlers = (dir: string): string[] =>
  readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    return statSync(caminho).isDirectory()
      ? listarHandlers(caminho)
      : caminho.endsWith(".ts")
        ? [caminho]
        : [];
  });

const papeisDoHandler = (arquivo: string): string[] | null => {
  const fonte = readFileSync(arquivo, "utf8");
  const match = fonte.match(/requireRole\(\s*([^)]*)\)/s);
  if (!match) return null;
  return Array.from(match[1].matchAll(/"([a-z]+)"/g), (m) => m[1]);
};

const ROTAS_FINANCEIRAS_OU_DE_USUARIOS = [
  /^configPrecos\//,
  /^despesas\//,
  /^financeiro\//,
  /^mensalidades\//,
  /^pagamentos\//,
  /^relatorios\//,
  /^usuarios\/(createUsuario|getUsuarioById|listUsuarios|redefinirSenhaUsuario|removeUsuario|updateUsuario)\.ts$/,
];

const SEM_PAPEL_EXIGIDO = [
  "anexos/limparAnexosOrfaos.ts",
  "auth/customMessage.ts",
  "configPrecos/listPlanos.ts",
  "criancas/notificarAniversariantes.ts",
  "financeiro/dispararCobrancas.ts",
  "financeiro/marcarInadimplentes.ts",
  "manutencao/limparDadosAnoAnterior.ts",
  "mensalidades/gerarMensalidades.ts",
  "mensalidades/gerarMensalidadesAno.ts",
  "pagamentos/reconciliarPagamentosPendentes.ts",
  "pagamentos/removerPagamentosNaoPagos.ts",
  "simulador/simular.ts",
  "webhooks/mercadopago.ts",
];

const handlers = listarHandlers(HANDLERS_DIR).map((arquivo) => ({
  rota: relative(HANDLERS_DIR, arquivo),
  papeis: papeisDoHandler(arquivo),
}));

const protegidos = handlers.filter(
  (h): h is { rota: string; papeis: string[] } => h.papeis !== null,
);

const ehRestrita = (rota: string) =>
  ROTAS_FINANCEIRAS_OU_DE_USUARIOS.some((regra) => regra.test(rota));

describe("matriz de acesso", () => {
  it("só crons, gatilhos e rotas públicas conhecidas dispensam papel", () => {
    expect(
      handlers.filter((h) => h.papeis === null).map((h) => h.rota).sort(),
    ).toEqual(SEM_PAPEL_EXIGIDO);
  });

  it.each(protegidos.map((h) => [h.rota, h.papeis]))(
    "%s declara papéis que o teste consegue ler",
    (_rota, papeis) => {
      expect(papeis).not.toHaveLength(0);
    },
  );

  it.each(
    protegidos.filter((h) => ehRestrita(h.rota)).map((h) => [h.rota, h.papeis]),
  )("%s fica fora do alcance da coordenação", (_rota, papeis) => {
    expect(papeis).not.toContain("coordenacao");
  });

  it.each(
    protegidos
      .filter((h) => !ehRestrita(h.rota) && h.papeis.includes("admin"))
      .map((h) => [h.rota, h.papeis]),
  )("%s libera a coordenação junto com o admin", (_rota, papeis) => {
    expect(papeis).toContain("coordenacao");
  });
});

describe("papel coordenacao", () => {
  it("é reconhecido na claim de grupos do Cognito", () => {
    expect(parseGroupsClaim("[coordenacao]")).toEqual(["coordenacao"]);
  });

  it("conta como gestão, assim como o admin", () => {
    expect(isGestao("coordenacao")).toBe(true);
    expect(isGestao("admin")).toBe(true);
    expect(isGestao("professor")).toBe(false);
    expect(isGestao("responsavel")).toBe(false);
    expect(isGestao(undefined)).toBe(false);
  });

  const eventoDoPapel = (papel: string) => ({
    requestContext: {
      authorizer: {
        jwt: {
          claims: { sub: "sub-1", email: "c@aquarela.com", "cognito:groups": `[${papel}]` },
        },
      },
    },
  });

  it("é barrado pelo roleGuard em rota exclusiva do admin", async () => {
    const handler = requireRole("admin")(async () => ({ statusCode: 200, body: "" }));
    await expect(handler(eventoDoPapel("coordenacao"))).rejects.toMatchObject({
      statusCode: 403,
    });
  });

  it("passa pelo roleGuard quando a rota inclui a coordenação", async () => {
    const handler = requireRole("admin", "coordenacao")(async () => ({
      statusCode: 200,
      body: "",
    }));
    await expect(handler(eventoDoPapel("coordenacao"))).resolves.toMatchObject({
      statusCode: 200,
    });
  });

  const coordenacao = { _id: "coord-1", papel: "coordenacao" } as any;

  it("edita qualquer criança, inclusive plano e responsáveis", () => {
    const crianca = { _id: "c-1", responsaveis: [] } as any;
    expect(() =>
      assertPodeEditarCrianca(coordenacao, crianca, { financeiro: { diaVencimento: 10 } }),
    ).not.toThrow();
    expect(() =>
      assertMutacaoResponsaveis(coordenacao, crianca, {
        responsaveis: [{ nome: "Novo", cpf: "1", podeRetirar: true }],
      } as any),
    ).not.toThrow();
  });

  it("edita qualquer professor, inclusive o e-mail", () => {
    const professor = { _id: "p-1", usuarioId: "outro" } as any;
    expect(() =>
      assertPodeEditarProfessor(coordenacao, professor, { email: "novo@aquarela.com" }),
    ).not.toThrow();
  });
});
