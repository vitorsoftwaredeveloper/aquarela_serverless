import { validateBody } from "../../src/middlewares/validate";
import { updateProfessorSchema } from "../../src/schemas/professores/updateProfessor.schema";
import { updateTurmaSchema } from "../../src/schemas/turmas/updateTurma.schema";

describe("schemas de edição", () => {
  it("campo opcional aceita null para ser apagado", () => {
    expect(() =>
      validateBody(updateTurmaSchema, JSON.stringify({ descricao: null })),
    ).not.toThrow();
    expect(() =>
      validateBody(updateProfessorSchema, JSON.stringify({ formacao: null })),
    ).not.toThrow();
  });

  it("campo obrigatório não aceita null", () => {
    expect(() =>
      validateBody(updateTurmaSchema, JSON.stringify({ nome: null })),
    ).toThrow(expect.objectContaining({ statusCode: 400 }));
  });
});
