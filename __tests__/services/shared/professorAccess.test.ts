import { assertPodeEditarProfessor } from "../../../src/services/shared/professorAccess";

const professor = { _id: "p-1", usuarioId: "u-1" } as any;
const dono = { _id: "u-1", papel: "professor" } as any;

describe("assertPodeEditarProfessor", () => {
  it("professor edita os próprios dados", () => {
    expect(() =>
      assertPodeEditarProfessor(dono, professor, {}),
    ).not.toThrow();
  });

  it("professor não troca o próprio e-mail", () => {
    expect(() =>
      assertPodeEditarProfessor(dono, professor, { email: "novo@exemplo.com" }),
    ).toThrow(expect.objectContaining({ statusCode: 403 }));
  });

  it("professor não edita o cadastro de outro", () => {
    expect(() =>
      assertPodeEditarProfessor({ ...dono, _id: "u-2" }, professor, {}),
    ).toThrow(expect.objectContaining({ statusCode: 403 }));
  });
});
