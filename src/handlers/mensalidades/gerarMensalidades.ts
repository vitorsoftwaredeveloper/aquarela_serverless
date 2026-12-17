import { gerarMensalidadesDoMesService } from "../../services/mensalidades/gerarMensalidades";

export const execute = async (): Promise<void> => {
  const now = new Date();
  const ano = now.getUTCFullYear();
  const mes = now.getUTCMonth() + 1;

  const resultado = await gerarMensalidadesDoMesService(ano, mes);
  console.log("gerarMensalidades", { ano, mes, ...resultado });
};
