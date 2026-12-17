export const idsUnicos = (ids: unknown[]): string[] => [
  ...new Set(ids.filter(Boolean).map(String)),
];

export const indexarPorId = <T extends { _id: unknown }>(
  itens: T[],
): Map<string, T> => new Map(itens.map((item) => [String(item._id), item]));

export const acrescentarNoGrupo = <T>(
  grupos: Map<string, T[]>,
  chave: string,
  item: T,
): void => {
  grupos.set(chave, [...(grupos.get(chave) ?? []), item]);
};

export const emSequencia = async <T, R>(
  itens: T[],
  operacao: (item: T) => Promise<R>,
): Promise<R[]> => {
  const resultados: R[] = [];
  for (const item of itens) resultados.push(await operacao(item));
  return resultados;
};
