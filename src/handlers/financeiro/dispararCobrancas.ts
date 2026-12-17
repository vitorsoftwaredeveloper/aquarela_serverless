import { dispararCobrancasService } from "../../services/financeiro/dispararCobrancas";
import { hojeMeiaNoiteBrasil } from "../../utils/date";
import { GatilhoCobranca } from "../../types/mensalidades";

export const execute = async (): Promise<void> => {
  const dia = hojeMeiaNoiteBrasil().getUTCDate();
  const gatilho: GatilhoCobranca = dia === 20 ? "dia20" : "dia05";

  const resultado = await dispararCobrancasService(gatilho, false);
  console.log("dispararCobrancas", { gatilho, ...resultado });
};
