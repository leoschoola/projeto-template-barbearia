import { test, expect, fazerLogin, abrirMenu, toast, CONTA_BARBEIRO, registrarViaApi, tokenViaApi, agendarViaApi, dataUnicaFutura } from '../helpers';

/** Conta de barbeiro do seed de desenvolvimento (vinculada ao Rafael Souza). */
test.describe('Agenda do barbeiro (API real)', () => {
  test('barbeiro vê só os próprios agendamentos e pode cancelar', async ({ page, request }) => {
    const cliente = await registrarViaApi(request);
    const token = await tokenViaApi(request, cliente);
    const data = dataUnicaFutura();
    await agendarViaApi(request, token, { barbeiro: 'Rafael Souza', servico: 'Corte + barba', data, horario: '17:00' });
    await agendarViaApi(request, token, { barbeiro: 'Lucas Ferreira', servico: 'Sobrancelha', data, horario: '17:00' });

    await fazerLogin(page, CONTA_BARBEIRO);
    await (await abrirMenu(page)).getByRole('link', { name: 'Agenda', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Minha Agenda' })).toBeVisible();

    await page.getByLabel('Data').fill(data);
    const itens = page.locator('.agendamento-item', { hasText: cliente.nome });
    await expect(itens).toHaveCount(1); // o agendamento com o Lucas não aparece
    await expect(itens).toContainText('Corte + barba');
    await expect(itens).toContainText('Rafael Souza');

    await itens.getByRole('button', { name: 'Cancelar agendamento' }).click();
    await expect(toast(page)).toContainText('Agendamento cancelado.');
    await expect(itens.locator('.agendamento-item__status')).toContainText('Cancelado');
  });

  test('barbeiro não tem controles de admin', async ({ page }) => {
    await fazerLogin(page, CONTA_BARBEIRO);
    await page.goto('/produtos');
    await expect(page.getByRole('button', { name: /Adicionar Produto/ })).toHaveCount(0);
    await expect(page.locator('.admin-controles')).toHaveCount(0);
  });
});
