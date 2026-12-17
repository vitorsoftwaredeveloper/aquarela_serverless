import mongoose from "mongoose";
import { CriancaSchema } from "../../src/models/Crianca";

it("aceita o plano fixo enviado pelo cadastro", () => {
  const Crianca = mongoose.model("criancaTeste", CriancaSchema);

  const crianca = new Crianca({
    financeiro: {
      planoId: "singleton",
      valorMensalidade: 1500,
      diaVencimento: 10,
    },
  });

  expect(crianca.validateSync("financeiro")).toBeUndefined();
  expect(crianca.get("financeiro.planoId")).toBe("singleton");
});
