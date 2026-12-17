import { ErroApi, mensagemDeErro, requisicao } from './config';

/** Resposta mínima no formato que o fetch devolve (o jsdom do Jest 27 não tem Response). */
function respostaFalsa(status: number, corpo?: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => {
      if (corpo === undefined) throw new Error('sem corpo');
      return corpo;
    },
  };
}

/** Executa a promessa e devolve o ErroApi lançado (falha o teste se não lançar). */
async function capturarErro(promessa: Promise<unknown>): Promise<ErroApi> {
  try {
    await promessa;
  } catch (e) {
    return e as ErroApi;
  }
  throw new Error('a requisição deveria ter falhado');
}

afterEach(() => {
  jest.restoreAllMocks();
  localStorage.clear();
});

describe('requisicao', () => {
  test('envia o token salvo e devolve o JSON', async () => {
    localStorage.setItem('fahcortes_token', 'meu-token');
    const fetchMock = jest.fn().mockResolvedValue(respostaFalsa(200, [{ id: 1 }]));
    global.fetch = fetchMock as unknown as typeof fetch;

    const dados = await requisicao<{ id: number }[]>('/barbeiros');

    expect(dados).toEqual([{ id: 1 }]);
    const [url, opcoes] = fetchMock.mock.calls[0];
    expect(url).toBe('http://localhost:8080/barbeiros');
    expect(opcoes.headers.Authorization).toBe('Bearer meu-token');
    expect(opcoes.headers['Content-Type']).toBe('application/json');
  });

  test('204 devolve undefined', async () => {
    global.fetch = jest.fn().mockResolvedValue(respostaFalsa(204)) as unknown as typeof fetch;
    await expect(requisicao('/produtos/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  test('erro da API vira ErroApi com a mensagem do back-end', async () => {
    global.fetch = jest.fn().mockResolvedValue(
      respostaFalsa(409, { status: 409, mensagem: 'o barbeiro já tem um agendamento neste horário' })
    ) as unknown as typeof fetch;

    const erro = await capturarErro(requisicao('/agendamentos', { method: 'POST' }));
    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro.status).toBe(409);
    expect(erro.message).toBe('o barbeiro já tem um agendamento neste horário');
  });

  test('erro sem corpo JSON usa mensagem genérica com o status', async () => {
    global.fetch = jest.fn().mockResolvedValue(respostaFalsa(500)) as unknown as typeof fetch;
    const erro = await capturarErro(requisicao('/planos'));
    expect(erro.message).toBe('Erro 500');
  });

  test('falha de rede vira ErroApi com status 0', async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch')) as unknown as typeof fetch;
    const erro = await capturarErro(requisicao('/planos'));
    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro.status).toBe(0);
  });
});

describe('mensagemDeErro', () => {
  test('capitaliza a mensagem do back-end', () => {
    expect(mensagemDeErro(new ErroApi(409, 'email já está em uso'))).toBe('Email já está em uso');
  });

  test('usa o texto padrão para erros desconhecidos', () => {
    expect(mensagemDeErro(new Error('x'), 'Padrão')).toBe('Padrão');
  });
});
