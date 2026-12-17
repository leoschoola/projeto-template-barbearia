/**
 * Dados iniciais do modo demonstração. Espelham o seed do back-end
 * (backend/src/main/resources/db/demo/R__dados_demo.sql).
 */

export interface UsuarioMock {
  id: number;
  nome: string;
  email: string;
  // Hash SHA-256 da senha (nunca o texto puro), mesmo sendo só o navegador de quem testa:
  // a pessoa pode ter digitado uma senha que usa em outros sites.
  senhaHash: string;
  telefone?: string;
  role: 'USER' | 'BARBEIRO' | 'ADMIN';
}

export interface BarbeiroMock {
  id: number;
  nome: string;
  especialidade: string;
  experiencia: string;
  fotoUrl?: string;
  ativo: boolean;
  curtidasBase: number; // curtidas "de outros clientes", para a demo não começar zerada
  curtidoPor: number[]; // ids de usuários da demo que curtiram
}

export interface ServicoMock {
  id: number;
  descricao: string;
  tempo: number;
  valor: number;
}

export interface PlanoMock {
  id: number;
  nome: string;
  subtitulo: string;
  preco: number;
  icone: string;
  beneficios: string[];
}

export interface ProdutoMock {
  id: number;
  nome: string;
  descricao: string;
  preco: number;
  imagemUrl?: string;
  estoque: number;
}

export interface UnidadeMock {
  id: number;
  nome: string;
  endereco: string;
  telefone: string;
  horarioFuncionamento: string;
}

export interface AgendamentoMock {
  id: number;
  clienteId: number;
  barbeiroId: number;
  servicoId: number;
  unidadeId?: number;
  dataHora: string;
  status: 'CONFIRMADO' | 'CANCELADO' | 'CONCLUIDO';
  observacoes?: string;
  criadoEm: string;
}

export interface BancoMock {
  proximoId: number;
  usuarios: UsuarioMock[];
  barbeiros: BarbeiroMock[];
  servicos: ServicoMock[];
  planos: PlanoMock[];
  produtos: ProdutoMock[];
  unidades: UnidadeMock[];
  agendamentos: AgendamentoMock[];
}

/** Conta de cliente da demonstração (mostrada na tela de login). */
export const CONTA_DEMO = {
  email: 'cliente@fahcortes.com',
  senha: 'senha123',
};

export function criarBancoInicial(): BancoMock {
  return {
    proximoId: 100,
    usuarios: [
      // senhaHash = sha256('fahcortes-demo:senha123')
      { id: 1, nome: 'Cliente Demo', email: CONTA_DEMO.email, senhaHash: 'fd5e4ca7a7593a80de083190a8c4b7bd96c97af3fae44b043603934944a9400e', telefone: '(11) 98888-7777', role: 'USER' },
    ],
    barbeiros: [
      { id: 1, nome: 'Gabriel Santos', especialidade: 'Platinado e coloração', experiencia: '4 anos de experiência', ativo: true, curtidasBase: 18, curtidoPor: [] },
      { id: 2, nome: 'Lucas Ferreira', especialidade: 'Barba e bigode', experiencia: '5 anos de experiência', ativo: true, curtidasBase: 27, curtidoPor: [] },
      { id: 3, nome: 'Mateus Oliveira', especialidade: 'Cortes clássicos', experiencia: '10 anos de experiência', ativo: true, curtidasBase: 41, curtidoPor: [] },
      { id: 4, nome: 'Rafael Souza', especialidade: 'Degradê e navalhado', experiencia: '8 anos de experiência', ativo: true, curtidasBase: 35, curtidoPor: [] },
    ],
    servicos: [
      { id: 1, descricao: 'Sobrancelha', tempo: 15, valor: 15 },
      { id: 2, descricao: 'Barba completa', tempo: 30, valor: 35 },
      { id: 3, descricao: 'Corte de cabelo', tempo: 40, valor: 45 },
      { id: 4, descricao: 'Corte + barba', tempo: 60, valor: 70 },
      { id: 5, descricao: 'Platinado', tempo: 120, valor: 150 },
    ],
    planos: [
      { id: 1, nome: 'Bronze', subtitulo: 'Para quem corta todo mês', preco: 79.9, icone: 'fa-bolt', beneficios: ['2 cortes por mês', 'Agendamento prioritário'] },
      { id: 2, nome: 'Prata', subtitulo: 'Cabelo e barba sempre em dia', preco: 129.9, icone: 'fa-star', beneficios: ['Cortes ilimitados', '2 barbas por mês', '10% de desconto em produtos'] },
      { id: 3, nome: 'Ouro', subtitulo: 'A experiência completa', preco: 199.9, icone: 'fa-crown', beneficios: ['Cortes e barbas ilimitados', 'Sobrancelha inclusa', '20% de desconto em produtos', 'Bebida cortesia'] },
    ],
    produtos: [
      { id: 1, nome: 'Balm pós-barba', descricao: 'Acalma a pele', preco: 29.9, estoque: 20 },
      { id: 2, nome: 'Óleo para barba', descricao: 'Hidrata e perfuma', preco: 34.9, estoque: 30 },
      { id: 3, nome: 'Pomada modeladora', descricao: 'Efeito matte, fixação forte', preco: 39.9, estoque: 25 },
      { id: 4, nome: 'Shampoo antiqueda', descricao: '250 ml', preco: 44.9, estoque: 15 },
    ],
    unidades: [
      { id: 1, nome: 'Unidade Centro', endereco: 'Av. Paulista, 1000 - Bela Vista, São Paulo - SP', telefone: '(11) 3333-1000', horarioFuncionamento: 'Seg a Sáb, 9h às 20h' },
      { id: 2, nome: 'Unidade Pinheiros', endereco: 'Rua dos Pinheiros, 500 - Pinheiros, São Paulo - SP', telefone: '(11) 3333-2000', horarioFuncionamento: 'Seg a Sáb, 10h às 21h' },
    ],
    agendamentos: [],
  };
}
