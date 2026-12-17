import { test, expect, abrirMenu } from '../helpers';

test.describe('Menu do cabeçalho', () => {
  test('fecha ao escolher uma opção', async ({ page }) => {
    await page.goto('/');
    const botao = page.locator('.menu-hamburguer');
    await expect(botao).toHaveAttribute('aria-expanded', 'false');

    const menu = await abrirMenu(page);
    await expect(page.getByRole('button', { name: 'Fechar menu' })).toHaveAttribute('aria-expanded', 'true');

    await menu.getByRole('link', { name: 'Produtos' }).click();
    await expect(page).toHaveURL('/produtos');
    await expect(menu).toBeHidden();
    await expect(page.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  test('fecha ao clicar na opção da página em que já está', async ({ page }) => {
    await page.goto('/produtos');
    const menu = await abrirMenu(page);
    await menu.getByRole('link', { name: 'Produtos' }).click();
    await expect(menu).toBeHidden();
  });

  test('fecha com a tecla Esc', async ({ page }) => {
    await page.goto('/');
    const menu = await abrirMenu(page);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });

  test('fecha ao tocar fora do menu', async ({ page }) => {
    await page.goto('/barbeiros');
    const menu = await abrirMenu(page);
    // Canto inferior esquerdo: fora do menu (que abre à direita) em qualquer largura de tela.
    const { height } = page.viewportSize()!;
    await page.mouse.click(10, height - 10);
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL('/barbeiros');
  });

  test('botão alterna abrir e fechar', async ({ page }) => {
    await page.goto('/');
    const menu = await abrirMenu(page);
    await page.getByRole('button', { name: 'Fechar menu' }).click();
    await expect(menu).toBeHidden();
  });
});
