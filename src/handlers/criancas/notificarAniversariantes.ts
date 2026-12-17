import { notificarAniversariantesService } from "../../services/criancas/notificarAniversariantes";

export const execute = async (): Promise<void> => {
  const resultado = await notificarAniversariantesService();
  console.log("notificarAniversariantes", resultado);
};
