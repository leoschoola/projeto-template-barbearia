import { test, expect, fazerLogin, toast } from '../helpers';

test.describe('Curtidas de barbeiros', () => {
  test('visitante que tenta curtir é levado ao login', async ({ page }) => {
    await page.goto('/barbeiros');
    await page.locator('.barbeiro__card', { hasText: 'Rafael Souza' }).locator('.barbeiro__curtir').click();
    await expect(toast(page)).toContainText('Faça login para curtir um barbeiro.');
    await expect(page).toHaveURL('/login');
  });

  test('cliente curte e descurte; a curtida persiste após recarregar', async ({ page, cliente }) => {
    await fazerLogin(page, cliente);
    await page.goto('/barbeiros');

    const card = page.locator('.barbeiro__card', { hasText: 'Gabriel Santos' });
    const botao = card.locator('.barbeiro__curtir');
    const antes = Number(await botao.locator('span').textContent());
    await expect(botao).toHaveAttribute('aria-pressed', 'false');

    await botao.click();
    await expect(toast(page)).toContainText('Você curtiu Gabriel Santos!');
    await expect(botao).toHaveAttribute('aria-pressed', 'true');
    await expect(botao.locator('span')).toHaveText(String(antes + 1));
    await expect(card.locator('.barbeiro__nota')).toHaveText(String(antes + 1));

    await page.reload();
    await expect(botao).toHaveAttribute('aria-pressed', 'true');
    await expect(botao.locator('span')).toHaveText(String(antes + 1));

    await botao.click();
    await expect(botao).toHaveAttribute('aria-pressed', 'false');
    await expect(botao.locator('span')).toHaveText(String(antes));
  });
});
