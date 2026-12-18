export const notificarSemFalhar = async (
  descricao: string,
  contexto: Record<string, string>,
  notificar: () => Promise<void>,
): Promise<void> => {
  try {
    await notificar();
  } catch (error) {
    console.error(`falha ao notificar ${descricao}`, { ...contexto, error });
  }
};
