import { test, expect, fazerLogin, abrirMenu, toast, registrarViaApi, tokenViaApi, agendarViaApi, dataUnicaFutura } from '../helpers';

const ADMIN = {
  email: process.env.E2E_ADMIN_EMAIL ?? '',
  senha: process.env.E2E_ADMIN_PASSWORD ?? '',
};

// PNG 1x1 válido para testar o upload de imagem.
const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

function sufixo(): string {
  return Math.random().toString(36).slice(2, 7);
}

test.describe('Painel do administrador (API real)', () => {
  test.skip(!ADMIN.email || !ADMIN.senha, 'defina E2E_ADMIN_EMAIL e E2E_ADMIN_PASSWORD');

  test.beforeEach(async ({ page }) => {
    await fazerLogin(page, ADMIN);
  });

  test('admin vê o link da agenda e os controles de edição, sem botão de curtir', async ({ page }) => {
    await expect((await abrirMenu(page)).getByRole('link', { name: 'Agenda', exact: true })).toBeVisible();
    await page.goto('/barbeiros');
    await expect(page.getByRole('button', { name: /Adicionar Barbeiro/ })).toBeVisible();
    await expect(page.locator('.barbeiro__card').first().locator('.admin-controles')).toBeVisible();
    await expect(page.locator('.barbeiro__curtir')).toHaveCount(0);
  });

  test('barbeiros: cadastra com foto, edita e remove', async ({ page }) => {
    const nome = `Barbeiro E2E ${sufixo()}`;
    await page.goto('/barbeiros');

    await page.getByRole('button', { name: /Adicionar Barbeiro/ }).click();
    await page.getByLabel('Nome completo').fill(nome);
    await page.getByLabel('Especialidade').fill('Navalhado');
    await page.getByLabel('Experiência').fill('2 anos de experiência');
    await page.getByLabel('Foto do barbeiro').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: PNG_1X1 });
    await expect(page.locator('.modal__imagem-previa')).toHaveAttribute('src', /^data:image\/png;base64,/);
    await page.getByRole('button', { name: 'Adicionar', exact: true }).click();

    await expect(toast(page)).toContainText(`Barbeiro "${nome}" adicionado com sucesso!`);
    const card = page.locator('.barbeiro__card', { hasText: nome });
    await expect(card).toContainText('Navalhado');
    await expect(card.locator('img')).toHaveAttribute('src', /^data:image\/png;base64,/);

    // Edita
    await card.getByTitle('Editar barbeiro').click();
    await expect(page.getByLabel('Nome completo')).toHaveValue(nome);
    await page.getByLabel('Especialidade').fill('Degradê navalhado');
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await expect(toast(page)).toContainText(`Barbeiro "${nome}" atualizado com sucesso!`);
    await expect(card).toContainText('Degradê navalhado');

    // Persistiu no banco
    await page.reload();
    await expect(page.locator('.barbeiro__card', { hasText: nome })).toContainText('Degradê navalhado');

    // Remove (remoção lógica: some da vitrine e do agendamento)
    await page.locator('.barbeiro__card', { hasText: nome }).getByTitle('Remover barbeiro').click();
    await expect(toast(page)).toContainText(`Barbeiro "${nome}" removido.`);
    await page.reload();
    await expect(page.locator('.barbeiro__card', { hasText: nome })).toHaveCount(0);
    await page.goto('/agendar');
    await expect(page.locator('#barbeiro option', { hasText: nome })).toHaveCount(0);
  });

  test('produtos: valida preço, cadastra, edita e remove', async ({ page }) => {
    const nome = `Produto E2E ${sufixo()}`;
    await page.goto('/produtos');

    await page.getByRole('button', { name: /Adicionar Produto/ }).click();
    await page.getByLabel('Nome do produto').fill(nome);

    // A máscara limita a 2 casas e o formulário recusa valor incompleto
    await page.getByLabel('Preço (R$)').fill(',');
    await page.getByRole('button', { name: 'Adicionar', exact: true }).click();
    await expect(page.locator('.erro-campo')).toHaveText('Informe um preço válido. Ex: 52,90');
    await page.getByLabel('Preço (R$)').fill('52,999');
    await expect(page.getByLabel('Preço (R$)')).toHaveValue('52,99');
    await page.getByRole('button', { name: 'Adicionar', exact: true }).click();

    await expect(toast(page)).toContainText(`Produto "${nome}" adicionado com sucesso!`);
    const card = page.locator('.produto__card', { hasText: nome });
    await expect(card.locator('.produto__preco-atual')).toHaveText('R$ 52,99');

    await card.getByTitle('Editar produto').click();
    await expect(page.getByLabel('Preço (R$)')).toHaveValue('52,99');
    await page.getByLabel('Preço (R$)').fill('60,00');
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await expect(card.locator('.produto__preco-atual')).toHaveText('R$ 60,00');

    await card.getByTitle('Remover produto').click();
    await expect(toast(page)).toContainText(`Produto "${nome}" removido.`);
    await page.reload();
    await expect(page.locator('.produto__card', { hasText: nome })).toHaveCount(0);
  });

  test('planos: cadastra com benefícios e ícone, edita e remove', async ({ page }) => {
    const nome = `Plano${sufixo()}`;
    await page.goto('/planos');

    await page.getByRole('button', { name: /Adicionar Plano/ }).click();
    await page.getByLabel('Nome do plano').fill(nome);
    await page.getByLabel('Ícone').selectOption('fa-gem');
    await page.getByLabel('Subtítulo').fill('Plano criado no E2E');
    await page.getByLabel('Valor mensal (R$)').fill('99,90');
    await page.getByLabel('Benefícios (um por linha)').fill('Corte semanal\n\n  Barba quinzenal  \n');
    await page.getByRole('button', { name: 'Adicionar', exact: true }).click();

    await expect(toast(page)).toContainText(`Plano "${nome}" adicionado com sucesso!`);
    const card = page.locator('.plano__card', { hasText: nome });
    await expect(card.locator('.plano__preco')).toHaveText('R$ 99,90/mês');
    await expect(card.locator('.plano__item')).toHaveText(['Corte semanal', 'Barba quinzenal']);
    await expect(card.locator('.plano__icone-container i')).toHaveClass(/fa-gem/);

    await card.getByRole('button', { name: /Editar plano/ }).click();
    await expect(page.getByLabel('Benefícios (um por linha)')).toHaveValue('Corte semanal\nBarba quinzenal');
    await page.getByLabel('Valor mensal (R$)').fill('109,90');
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    await expect(card.locator('.plano__preco')).toHaveText('R$ 109,90/mês');

    await card.getByRole('button', { name: /Remover plano/ }).click();
    await expect(toast(page)).toContainText(`Plano "${nome}" removido.`);
    await page.reload();
    await expect(page.locator('.plano__card', { hasText: nome })).toHaveCount(0);
  });

  test('unidades: máscara e validação de telefone, cadastra e remove', async ({ page }) => {
    const nome = `Unidade E2E ${sufixo()}`;
    await page.goto('/unidades');

    await page.getByRole('button', { name: /Adicionar Unidade/ }).click();
    await page.getByLabel('Nome da unidade').fill(nome);
    await page.getByLabel('Endereço completo').fill('Rua Augusta, 200 - Consolação, São Paulo - SP');
    await page.getByLabel('Horário de funcionamento').fill('Seg a Sex, 8h às 18h');

    await page.getByLabel('Telefone').fill('1198');
    await page.getByRole('button', { name: 'Adicionar', exact: true }).click();
    await expect(page.locator('.erro-campo')).toContainText('Informe o telefone');

    await page.getByLabel('Telefone').fill('11987654321');
    await expect(page.getByLabel('Telefone')).toHaveValue('(11) 98765-4321');
    await page.getByRole('button', { name: 'Adicionar', exact: true }).click();

    await expect(toast(page)).toContainText(`Unidade "${nome}" adicionada com sucesso!`);
    const card = page.locator('.unidade__card', { hasText: nome });
    await expect(card).toContainText('(11) 98765-4321');
    await expect(card.locator('iframe')).toHaveAttribute('src', /Augusta/);

    await card.getByTitle('Remover unidade').click();
    await expect(toast(page)).toContainText(`Unidade "${nome}" removida.`);
    await expect(page.locator('.unidade__card', { hasText: nome })).toHaveCount(0);
  });

  test('agenda: vê agendamento de cliente, filtra por data e conclui o atendimento', async ({ page, request }) => {
    const cliente = await registrarViaApi(request);
    const data = dataUnicaFutura();
    await agendarViaApi(request, await tokenViaApi(request, cliente), {
      barbeiro: 'Mateus Oliveira', servico: 'Barba completa', data, horario: '16:00',
    });

    await (await abrirMenu(page)).getByRole('link', { name: 'Agenda', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Agenda da Barbearia' })).toBeVisible();

    await page.getByLabel('Data').fill(data);
    const item = page.locator('.agendamento-item', { hasText: cliente.nome });
    await expect(item).toContainText('Mateus Oliveira');
    await expect(item).toContainText('Barba completa');
    await expect(item).toContainText('16:00');

    await item.getByRole('button', { name: /Concluir/ }).click();
    await expect(toast(page)).toContainText('Atendimento marcado como concluído.');
    await expect(item.locator('.agendamento-item__status')).toContainText('Concluído');
    await expect(item.getByRole('button')).toHaveCount(0);

    await page.getByLabel('Status').selectOption('CONFIRMADO');
    await expect(page.locator('.agendamento-item', { hasText: cliente.nome })).toHaveCount(0);
    await page.getByLabel('Status').selectOption('CONCLUIDO');
    await expect(page.locator('.agendamento-item', { hasText: cliente.nome })).toHaveCount(1);
  });
});
