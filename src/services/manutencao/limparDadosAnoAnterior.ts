import { AgendaRepository } from "../../repositories/agenda.repository";
import { MensagemRepository } from "../../repositories/mensagem.repository";
import { PagamentoRepository } from "../../repositories/pagamento.repository";
import { RelatorioAnualRepository } from "../../repositories/relatorioAnual.repository";
import { hojeMeiaNoiteBrasil, inicioMesBrasil } from "../../utils/date";
import { anosComPagamento } from "../financeiro/anoFinanceiro";
import { removerArquivos } from "../shared/arquivos";
import { gerarRelatorioAnualService } from "../relatorios/gerarRelatorioAnual";

export interface IResultadoLimpezaAnual {
  anosConsolidados: number[];
  agendasRemovidas: number;
  mensagensRemovidas: number;
  pagamentosRemovidos: number;
}

const consolidarAnosEmAberto = async (viradaDoAno: Date): Promise<number[]> => {
  const anos = await anosComPagamento(viradaDoAno);
  const fechados = await RelatorioAnualRepository.find(
    { ano: { $in: anos } },
    { ano: 1 },
  );
  const emAberto = anos.filter(
    (ano) => !fechados.some((relatorio) => relatorio.ano === ano),
  );

  for (const ano of emAberto) {
    await gerarRelatorioAnualService(ano);
  }

  return emAberto;
};

/**
 * Expurgo anual de histórico. Consolida o fechamento financeiro de cada ano
 * afetado ANTES de apagar — depois do `deleteMany` os `pagamentos` não
 * existem mais e `relatoriosAnuais` vira a única fonte do histórico. Cadastro
 * da criança, mensalidades e despesas não são tocados.
 */
export const limparDadosAnoAnteriorService =
  async (): Promise<IResultadoLimpezaAnual> => {
    const anoAtual = hojeMeiaNoiteBrasil().getUTCFullYear();
    const primeiroDiaDoAno = new Date(Date.UTC(anoAtual, 0, 1));
    const viradaDoAno = inicioMesBrasil(anoAtual, 1);

    const anosConsolidados = await consolidarAnosEmAberto(viradaDoAno);

    const [agendas, mensagens] = await Promise.all([
      AgendaRepository.find({ data: { $lt: primeiroDiaDoAno } }, { anexos: 1 }),
      MensagemRepository.find(
        { createdAt: { $lt: viradaDoAno } },
        { anexos: 1 },
      ),
    ]);

    await removerArquivos(
      [...agendas, ...mensagens].flatMap((registro) => registro.anexos ?? []),
    );

    const [agendasResultado, mensagensResultado, pagamentosResultado] =
      await Promise.all([
        AgendaRepository.deleteMany({ data: { $lt: primeiroDiaDoAno } }),
        MensagemRepository.deleteMany({ createdAt: { $lt: viradaDoAno } }),
        // Mesmo critério da consolidação (`pagoEm`, não `createdAt`): senão o
        // PIX gerado em dezembro e pago em janeiro cairia aqui sem estar em
        // nenhum fechamento — some do caixa do ano novo. Pagamento sem baixa
        // não é problema deste cron, o `removerPagamentosNaoPagos` diário já
        // apaga tudo que não é `pago`.
        PagamentoRepository.deleteMany({
          status: "pago",
          pagoEm: { $lt: viradaDoAno },
        }),
      ]);

    return {
      anosConsolidados,
      agendasRemovidas: agendasResultado.deletedCount,
      mensagensRemovidas: mensagensResultado.deletedCount,
      pagamentosRemovidos: pagamentosResultado.deletedCount,
    };
  };
