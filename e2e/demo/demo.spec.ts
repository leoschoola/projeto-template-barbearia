import { test, expect, CONTA_DEMO, fazerLogin } from '../helpers';

/** Comportamentos exclusivos do site publicado (modo demonstração). */
test.describe('Modo demonstração', () => {
  test('login mostra a conta demo e o botão preenche o formulário', async ({ page }) => {
    await page.goto('/login');
    const caixa = page.locator('.login-demo');
    await expect(caixa).toContainText('Versão de demonstração');
    await expect(caixa).toContainText(`${CONTA_DEMO.email} / ${CONTA_DEMO.senha}`);

    await caixa.getByRole('button', { name: 'Preencher conta demo' }).click();
    await expect(page.getByLabel('E-mail')).toHaveValue(CONTA_DEMO.email);
    await expect(page.getByLabel('Senha')).toHaveValue(CONTA_DEMO.senha);

    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.getByRole('banner')).toContainText('Olá, Cliente Demo');
  });

  test('"Mais curtidos" coloca o barbeiro com mais curtidas primeiro', async ({ page }) => {
    await page.goto('/barbeiros');
    await expect(page.locator('.barbeiro__card').first()).toContainText('Gabriel Santos'); // ordem alfabética
    await page.getByRole('button', { name: 'Mais curtidos' }).click();
    await expect(page.locator('.barbeiro__card').first()).toContainText('Mateus Oliveira'); // 41 curtidas
  });

  test('dados de cada visitante ficam isolados no próprio navegador', async ({ browser, baseURL }) => {
    const visitanteA = await browser.newContext({ baseURL });
    const paginaA = await visitanteA.newPage();
    await fazerLogin(paginaA, CONTA_DEMO);
    await paginaA.goto('/barbeiros');
    await paginaA.locator('.barbeiro__card', { hasText: 'Lucas Ferreira' }).locator('.barbeiro__curtir').click();
    await expect(paginaA.locator('.barbeiro__card', { hasText: 'Lucas Ferreira' }).locator('.barbeiro__curtir span')).toHaveText('28');

    const visitanteB = await browser.newContext({ baseURL });
    const paginaB = await visitanteB.newPage();
    await paginaB.goto('/barbeiros');
    await expect(paginaB.locator('.barbeiro__card', { hasText: 'Lucas Ferreira' }).locator('.barbeiro__curtir span')).toHaveText('27');

    await visitanteA.close();
    await visitanteB.close();
  });
});
