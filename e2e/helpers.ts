import { test as base, expect, APIRequestContext, Page } from '@playwright/test';

export const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8080';
export const CONTA_DEMO = { email: 'cliente@fahcortes.com', senha: 'senha123', nome: 'Cliente Demo' };
export const CONTA_BARBEIRO = { email: 'barbeiro@fahcortes.com', senha: 'senha123', nome: 'Rafael Souza' };

export interface Conta {
  nome: string;
  email: string;
  senha: string;
}

function sufixoUnico(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/** Data local YYYY-MM-DD daqui a N dias (formato do input date). */
export function dataDaquiA(dias: number): string {
  const d = new Date(Date.now() + dias * 86_400_000);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Data futura "única" para agendamentos. No projeto api o banco persiste entre execuções,
 * então sorteia um dia distante para dois testes não disputarem o mesmo horário.
 */
export function dataUnicaFutura(): string {
  return dataDaquiA(30 + Math.floor(Math.random() * 900));
}

export const HORARIOS = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00'];

// ---------- API real (só no projeto api) ----------

export async function registrarViaApi(request: APIRequestContext): Promise<Conta> {
  const conta = { nome: `Cliente E2E ${sufixoUnico()}`, email: `e2e.${sufixoUnico()}@teste.com`, senha: 'senha1234' };
  const resposta = await request.post(`${API_URL}/auth/register`, { data: conta });
  expect(resposta.status(), await resposta.text()).toBe(201);
  return conta;
}

export async function tokenViaApi(request: APIRequestContext, conta: Pick<Conta, 'email' | 'senha'>): Promise<string> {
  const resposta = await request.post(`${API_URL}/auth/login`, { data: { email: conta.email, senha: conta.senha } });
  expect(resposta.status()).toBe(200);
  return (await resposta.json()).token;
}

export async function idPorNome(request: APIRequestContext, recurso: string, campo: string, valor: string): Promise<number> {
  const lista: Array<Record<string, unknown>> = await (await request.get(`${API_URL}/${recurso}`)).json();
  const item = lista.find(i => i[campo] === valor);
  if (!item) throw new Error(`${recurso}: "${valor}" não encontrado`);
  return item.id as number;
}

export async function agendarViaApi(
  request: APIRequestContext,
  token: string,
  dados: { barbeiro: string; servico: string; data: string; horario: string }
): Promise<number> {
  const resposta = await request.post(`${API_URL}/agendamentos`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      barbeiroId: await idPorNome(request, 'barbeiros', 'nome', dados.barbeiro),
      servicoId: await idPorNome(request, 'servicos', 'descricao', dados.servico),
      dataHora: `${dados.data}T${dados.horario}:00`,
    },
  });
  expect(resposta.status(), await resposta.text()).toBe(201);
  return (await resposta.json()).id;
}

// ---------- UI ----------

/** Abre o menu do cabeçalho (o site usa menu recolhido em todas as larguras) e devolve a lista de links. */
export async function abrirMenu(page: Page) {
  const nav = page.locator('.cabecalho__navegacao');
  if (!(await nav.isVisible())) {
    await page.getByRole('button', { name: 'Abrir menu' }).click();
  }
  await expect(nav).toBeVisible();
  return nav;
}

export async function fazerLogin(page: Page, conta: Pick<Conta, 'email' | 'senha'>): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(conta.email);
  await page.getByLabel('Senha').fill(conta.senha);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).not.toHaveURL(/\/login$/);
  await expect((await abrirMenu(page)).getByRole('button', { name: 'Sair' })).toBeVisible();
}

/** Seleciona no <select> a opção cujo texto contém `texto` (os ids mudam entre mock e banco real). */
export async function selecionarPorTexto(page: Page, rotulo: string, texto: string): Promise<void> {
  const select = page.getByLabel(rotulo, { exact: true });
  await expect(select).toBeEnabled();
  const opcao = select.locator('option', { hasText: texto });
  await expect(opcao).toHaveCount(1);
  await select.selectOption((await opcao.getAttribute('value'))!);
}

export function toast(page: Page) {
  return page.locator('.toast__container');
}

/**
 * Fixture `cliente`: uma conta de cliente pronta para logar.
 *  - demo: a conta demo (cada teste tem um navegador novo, logo um "banco" mock novo).
 *  - api:  uma conta nova cadastrada na API, para os testes não interferirem entre si.
 */
export const test = base.extend<{ cliente: Conta; projeto: 'demo' | 'api'; semErrosNaPagina: void }>({
  projeto: async ({}, use, testInfo) => {
    await use(testInfo.project.name as 'demo' | 'api');
  },
  cliente: async ({ request, projeto }, use) => {
    await use(projeto === 'api' ? await registrarViaApi(request) : CONTA_DEMO);
  },
  /**
   * Automático em todo teste: falha se a página lançar erro JavaScript não tratado
   * ou se o overlay de erro do servidor de desenvolvimento aparecer.
   */
  semErrosNaPagina: [async ({ page }, use) => {
    const erros: string[] = [];
    page.on('pageerror', erro => erros.push(erro.message));
    // Bloqueios de segurança do navegador: CSP (vercel.json) e SRI (integrity no index.html).
    page.on('console', mensagem => {
      const texto = mensagem.text();
      if (mensagem.type() === 'error' && /Content Security Policy|Refused to|integrity|valid digest/i.test(texto)) {
        erros.push(texto);
      }
    });
    await use();
    expect(erros, 'erros JavaScript na página').toEqual([]);
    await expect(page.locator('#webpack-dev-server-client-overlay'), 'overlay de erro do dev server').toHaveCount(0);
  }, { auto: true }],
});

export { expect };
