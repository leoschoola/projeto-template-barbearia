/**
 * @jest-environment node
 *
 * Garante que o mock responde como a API Spring: mesmas rotas, status e mensagens.
 * O Jest 27 (CRA) isola os globais e não expõe o Response do Node, então o teste
 * usa uma versão mínima com o que o mock precisa (status, ok, text, json).
 */
import { responderMock } from './servidor';
import { CONTA_DEMO } from './dados';

class RespostaMinima {
  readonly ok: boolean;
  readonly status: number;
  private readonly corpo: string;

  constructor(corpo: string | null, init: { status?: number } = {}) {
    this.status = init.status ?? 200;
    this.ok = this.status >= 200 && this.status < 300;
    this.corpo = corpo ?? '';
  }

  async text(): Promise<string> {
    return this.corpo;
  }

  async json(): Promise<unknown> {
    return JSON.parse(this.corpo);
  }
}

if (typeof globalThis.Response === 'undefined') {
  Object.assign(globalThis, { Response: RespostaMinima });
}
// Web Crypto (hash das senhas do mock), também isolado pelo Jest 27.
if (typeof globalThis.crypto?.subtle === 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  Object.assign(globalThis, { crypto: require('crypto').webcrypto });
}

// localStorage em memória (o mock persiste o "banco" nele).
let memoria: Record<string, string> = {};
Object.assign(global, {
  localStorage: {
    getItem: (k: string) => (k in memoria ? memoria[k] : null),
    setItem: (k: string, v: string) => { memoria[k] = String(v); },
    removeItem: (k: string) => { delete memoria[k]; },
  },
});

beforeEach(() => {
  memoria = {};
});

async function chamar(endpoint: string, method = 'GET', corpo?: unknown, token?: string) {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const resposta = await responderMock(endpoint, {
    method,
    headers,
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  const texto = await resposta.text();
  return { status: resposta.status, corpo: texto ? JSON.parse(texto) : null };
}

async function loginDemo(): Promise<string> {
  const r = await chamar('/auth/login', 'POST', CONTA_DEMO);
  return r.corpo.token;
}

function dataFutura(dias = 2): string {
  const d = new Date(Date.now() + dias * 86_400_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

describe('catálogo', () => {
  test('lista barbeiros ativos em ordem alfabética, sem curtida para anônimos', async () => {
    const r = await chamar('/barbeiros');
    expect(r.status).toBe(200);
    expect(r.corpo.map((b: { nome: string }) => b.nome)).toEqual([
      'Gabriel Santos', 'Lucas Ferreira', 'Mateus Oliveira', 'Rafael Souza',
    ]);
    expect(r.corpo.every((b: { curtidoPorMim: boolean }) => !b.curtidoPorMim)).toBe(true);
  });

  test.each(['servicos', 'planos', 'produtos', 'unidades'])('GET /%s responde 200 com itens', async recurso => {
    const r = await chamar(`/${recurso}`);
    expect(r.status).toBe(200);
    expect(r.corpo.length).toBeGreaterThan(0);
  });

  test('recurso inexistente responde 404 no formato de erro da API', async () => {
    const r = await chamar('/produtos/999');
    expect(r.status).toBe(404);
    expect(r.corpo).toMatchObject({ status: 404, caminho: '/produtos/999' });
    expect(r.corpo.mensagem).toBeTruthy();
  });

  test('escrita no catálogo exige login (401) e admin (403)', async () => {
    expect((await chamar('/produtos', 'POST', { nome: 'x', preco: 1 })).status).toBe(401);
    const token = await loginDemo();
    expect((await chamar('/produtos', 'POST', { nome: 'x', preco: 1 }, token)).status).toBe(403);
  });
});

describe('autenticação', () => {
  test('login da conta demo devolve token, usuário e perfil', async () => {
    const r = await chamar('/auth/login', 'POST', CONTA_DEMO);
    expect(r.status).toBe(200);
    expect(r.corpo.role).toBe('USER');
    expect(r.corpo.usuario).toMatchObject({ id: 1, email: CONTA_DEMO.email });
    expect(r.corpo.usuario.senha).toBeUndefined();
  });

  test('senha errada responde 401 com mensagem fixa', async () => {
    const r = await chamar('/auth/login', 'POST', { ...CONTA_DEMO, senha: 'errada' });
    expect(r.status).toBe(401);
    expect(r.corpo.mensagem).toBe('email ou senha inválidos');
  });

  test('cadastro sempre cria USER e recusa email repetido (sem diferenciar maiúsculas)', async () => {
    const r = await chamar('/auth/register', 'POST', { nome: 'Ana', email: 'ana@x.com', senha: 'senha1234', role: 'ADMIN' });
    expect(r.status).toBe(201);
    expect(r.corpo.role).toBe('USER');
    expect((await chamar('/auth/register', 'POST', { nome: 'Ana', email: 'ANA@x.com', senha: 'senha1234' })).status).toBe(409);
  });

  test('/users/me exige token', async () => {
    expect((await chamar('/users/me')).status).toBe(401);
    const r = await chamar('/users/me', 'GET', undefined, await loginDemo());
    expect(r.corpo.email).toBe(CONTA_DEMO.email);
  });

  test('token adulterado é tratado como anônimo', async () => {
    expect((await chamar('/users/me', 'GET', undefined, 'abc.def.ghi')).status).toBe(401);
  });
});

describe('curtidas', () => {
  test('curtir é idempotente e descurtir remove', async () => {
    const token = await loginDemo();
    const base = (await chamar('/barbeiros/1')).corpo.curtidas;

    const curtido = await chamar('/barbeiros/1/curtir', 'POST', undefined, token);
    expect(curtido.corpo).toMatchObject({ curtidas: base + 1, curtidoPorMim: true });
    expect((await chamar('/barbeiros/1/curtir', 'POST', undefined, token)).corpo.curtidas).toBe(base + 1);

    const descurtido = await chamar('/barbeiros/1/curtir', 'DELETE', undefined, token);
    expect(descurtido.corpo).toMatchObject({ curtidas: base, curtidoPorMim: false });
  });

  test('curtir sem login responde 401', async () => {
    expect((await chamar('/barbeiros/1/curtir', 'POST')).status).toBe(401);
  });
});

describe('agendamentos', () => {
  const pedido = (data: string, horario = '10:00') => ({
    barbeiroId: 2, servicoId: 3, unidadeId: 1, dataHora: `${data}T${horario}:00`,
  });

  test('fluxo completo: cria, bloqueia horário, lista, cancela e libera', async () => {
    const token = await loginDemo();
    const data = dataFutura();

    const criado = await chamar('/agendamentos', 'POST', pedido(data), token);
    expect(criado.status).toBe(201);
    expect(criado.corpo).toMatchObject({ status: 'CONFIRMADO', barbeiro: { nome: 'Lucas Ferreira' }, unidade: { id: 1 } });

    expect((await chamar('/agendamentos', 'POST', pedido(data), token)).status).toBe(409);
    expect((await chamar(`/agendamentos/horarios-ocupados?barbeiroId=2&data=${data}`)).corpo).toEqual(['10:00']);
    expect((await chamar('/agendamentos/me', 'GET', undefined, token)).corpo).toHaveLength(1);

    const cancelado = await chamar(`/agendamentos/${criado.corpo.id}/cancelar`, 'PATCH', undefined, token);
    expect(cancelado.corpo.status).toBe('CANCELADO');
    expect((await chamar(`/agendamentos/${criado.corpo.id}/cancelar`, 'PATCH', undefined, token)).status).toBe(409);
    expect((await chamar(`/agendamentos/horarios-ocupados?barbeiroId=2&data=${data}`)).corpo).toEqual([]);
  });

  test('mesmo horário com outro barbeiro é permitido', async () => {
    const token = await loginDemo();
    const data = dataFutura();
    expect((await chamar('/agendamentos', 'POST', pedido(data), token)).status).toBe(201);
    expect((await chamar('/agendamentos', 'POST', { ...pedido(data), barbeiroId: 3 }, token)).status).toBe(201);
  });

  test('valida data no passado, barbeiro e serviço inexistentes', async () => {
    const token = await loginDemo();
    expect((await chamar('/agendamentos', 'POST', pedido('2020-01-01'), token)).status).toBe(400);
    expect((await chamar('/agendamentos', 'POST', { ...pedido(dataFutura()), barbeiroId: 99 }, token)).status).toBe(404);
    expect((await chamar('/agendamentos', 'POST', { ...pedido(dataFutura()), servicoId: 99 }, token)).status).toBe(404);
  });

  test('outra pessoa não cancela o agendamento (403) e cliente não vê a agenda da barbearia', async () => {
    const tokenDemo = await loginDemo();
    const criado = await chamar('/agendamentos', 'POST', pedido(dataFutura()), tokenDemo);

    await chamar('/auth/register', 'POST', { nome: 'Bia', email: 'bia@x.com', senha: 'senha1234' });
    const tokenBia = (await chamar('/auth/login', 'POST', { email: 'bia@x.com', senha: 'senha1234' })).corpo.token;

    expect((await chamar(`/agendamentos/${criado.corpo.id}/cancelar`, 'PATCH', undefined, tokenBia)).status).toBe(403);
    expect((await chamar('/agendamentos/me', 'GET', undefined, tokenBia)).corpo).toHaveLength(0);
    expect((await chamar('/agendamentos', 'GET', undefined, tokenBia)).status).toBe(403);
  });

  test('agendar exige login', async () => {
    expect((await chamar('/agendamentos', 'POST', pedido(dataFutura()))).status).toBe(401);
  });
});

describe('segurança do modo demonstração', () => {
  test('senha é guardada como hash, nunca em texto puro', async () => {
    await chamar('/auth/register', 'POST', { nome: 'Caio', email: 'caio@x.com', senha: 'MinhaSenhaReal1' });
    const salvo = Object.values(memoria).join('');
    expect(salvo).not.toContain('MinhaSenhaReal1');
    expect(salvo).toMatch(/"senhaHash":"[0-9a-f]{64}"/);
    // ...e o login com ela continua funcionando
    expect((await chamar('/auth/login', 'POST', { email: 'caio@x.com', senha: 'MinhaSenhaReal1' })).status).toBe(200);
  });

  test('cadastro exige letra e número na senha, igual ao back-end', async () => {
    const r = await chamar('/auth/register', 'POST', { nome: 'Dani', email: 'dani@x.com', senha: 'somenteletras' });
    expect(r.status).toBe(400);
    expect(r.corpo.mensagem).toBe('senha: a senha deve conter pelo menos uma letra e um número');
  });

  test('agendamento fora do horário de atendimento responde 400, igual ao back-end', async () => {
    const token = await loginDemo();
    const r = await chamar('/agendamentos', 'POST', {
      barbeiroId: 2, servicoId: 3, dataHora: `${dataFutura()}T12:00:00`,
    }, token);
    expect(r.status).toBe(400);
    expect(r.corpo.mensagem).toMatch(/^horário fora do atendimento/);
  });
});

describe('persistência', () => {
  test('os dados ficam salvos no localStorage entre chamadas', async () => {
    const token = await loginDemo();
    await chamar('/barbeiros/1/curtir', 'POST', undefined, token);
    expect(Object.keys(memoria)).toContain('fahcortes_mock_db_v2');
    expect((await chamar('/barbeiros/1', 'GET', undefined, token)).corpo.curtidoPorMim).toBe(true);
  });
});
