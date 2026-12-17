import { marcarInadimplentesService } from "../../services/financeiro/marcarInadimplentes";

export const execute = async (): Promise<void> => {
  const resultado = await marcarInadimplentesService();
  console.log("marcarInadimplentes", resultado);
};
