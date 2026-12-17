import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { CriancaRepository } from "../../repositories/crianca.repository";
import { TurmaRepository } from "../../repositories/turma.repository";
import { RelatorioAnualRepository } from "../../repositories/relatorioAnual.repository";
import { agregarMesesDoAno } from "../financeiro/mesesDoAno";
import {
  arredondar,
  janelaDoAno,
  mesBrasil,
  somar,
} from "../financeiro/anoFinanceiro";
import { idsUnicos, indexarPorId } from "../../utils/colecoes";
import { exigirEncontrado } from "../../utils/errors";
import {
  IRelatorioAnual,
  IRelatorioAnualCrianca,
  IRelatorioAnualTotais,
} from "../../types/relatorios";

interface IAgregadoCriancaMes {
  _id: { criancaId: unknown; mes: number };
  total: number;
  quantidade: number;
}

export const calcularRelatorioAnual = async (
  ano: number,
): Promise<Omit<IRelatorioAnual, "_id" | "createdAt" | "updatedAt">> => {
  // Sempre ao vivo (`agregarMesesDoAno`, não `getMesesDoAno`): é este cálculo
  // que produz o snapshot, então ler o snapshot aqui seria circular.
  const [meses, pagamentosPorCriancaMes] = await Promise.all([
    agregarMesesDoAno(ano),
    PagamentoRepository.aggregate<IAgregadoCriancaMes>([
      { $match: { status: "pago", pagoEm: janelaDoAno(ano) } },
      {
        $group: {
          _id: {
            criancaId: "$criancaId",
            mes: mesBrasil("$pagoEm"),
          },
          total: { $sum: "$valor" },
          quantidade: { $sum: 1 },
        },
      },
    ]),
  ]);

  const criancas = await montarCriancas(pagamentosPorCriancaMes);

  const totalPagamentos = arredondar(
    somar(meses.map((mes) => mes.pagamentos)),
  );
  const totalDespesas = arredondar(somar(meses.map((mes) => mes.despesas)));
  const quantidadePagamentos = somar(
    meses.map((mes) => mes.quantidadePagamentos),
  );

  const totais: IRelatorioAnualTotais = {
    pagamentos: totalPagamentos,
    despesas: totalDespesas,
    saldo: arredondar(totalPagamentos - totalDespesas),
    quantidadePagamentos,
    criancasComPagamento: criancas.length,
    ticketMedio: quantidadePagamentos
      ? arredondar(totalPagamentos / quantidadePagamentos)
      : 0,
  };

  return { ano, consolidadoEm: new Date(), totais, meses, criancas };
};

const montarCriancas = async (
  agregados: IAgregadoCriancaMes[],
): Promise<IRelatorioAnualCrianca[]> => {
  const criancas = await CriancaRepository.find(
    { _id: { $in: idsUnicos(agregados.map((item) => item._id.criancaId)) } },
    { nome: 1, turmaId: 1 },
  );
  const criancaPorId = indexarPorId(criancas);
  const turmaPorId = indexarPorId(
    await TurmaRepository.find(
      { _id: { $in: idsUnicos(criancas.map((crianca) => crianca.turmaId)) } },
      { nome: 1 },
    ),
  );

  const porCrianca = new Map<string, IRelatorioAnualCrianca>();

  for (const agregado of agregados) {
    const criancaId = String(agregado._id.criancaId);
    const crianca = criancaPorId.get(criancaId);

    if (!porCrianca.has(criancaId)) {
      porCrianca.set(criancaId, {
        criancaId,
        // Criança já removida do cadastro ainda aparece no fechamento —
        // o pagamento existiu e precisa somar no relatório.
        nome: crianca?.nome ?? "Criança removida",
        turmaNome: turmaPorId.get(String(crianca?.turmaId))?.nome ?? null,
        total: 0,
        meses: [],
      });
    }

    const linha = porCrianca.get(criancaId)!;
    linha.meses.push({
      mes: agregado._id.mes,
      valor: arredondar(agregado.total),
      quantidadePagamentos: agregado.quantidade,
    });
    linha.total = arredondar(linha.total + agregado.total);
  }

  return [...porCrianca.values()]
    .map((linha) => ({
      ...linha,
      meses: linha.meses.sort((a, b) => a.mes - b.mes),
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
};

export const gerarRelatorioAnualService = async (
  ano: number,
): Promise<IRelatorioAnual> => {
  const relatorio = await calcularRelatorioAnual(ano);

  await RelatorioAnualRepository.updateOne({ ano }, { $set: relatorio }, {
    upsert: true,
  });

  return exigirEncontrado(
    await RelatorioAnualRepository.findOne({ ano }),
    "Relatório anual não encontrado.",
  );
};
