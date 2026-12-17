import { test, expect } from '../helpers';

/** Comportamentos específicos de tela de celular (projeto demo-mobile, Pixel 5). */
test.describe('Celular', () => {
  test('página não tem rolagem horizontal', async ({ page }) => {
    for (const rota of ['/', '/barbeiros', '/planos', '/unidades', '/produtos', '/login', '/cadastro']) {
      await page.goto(rota);
      await page.waitForLoadState('networkidle');
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(sobra, `rolagem horizontal em ${rota}`).toBeLessThanOrEqual(0);
    }
  });

  test('unidades: sem mapa embutido (que renderiza minúsculo no celular), com link para o app de mapas', async ({ page }) => {
    await page.goto('/unidades');
    const card = page.locator('.unidade__card', { hasText: 'Unidade Centro' });
    await expect(card).toBeVisible();
    await expect(card.locator('iframe.unidade__mapa')).toBeHidden();
    await expect(card.getByRole('link', { name: /Ver no Mapa/ })).toBeVisible();

    // O card não fica com espaço vazio sobrando embaixo dos botões
    const alturas = await card.evaluate(el => {
      const botoes = el.querySelector('.unidade__botoes')!.getBoundingClientRect();
      const cartao = el.getBoundingClientRect();
      return { sobraAbaixoDosBotoes: cartao.bottom - botoes.bottom };
    });
    expect(alturas.sobraAbaixoDosBotoes).toBeLessThan(60);
  });

  test('menu cabe na tela do celular', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Abrir menu' }).click();
    const caixa = await page.locator('.cabecalho__navegacao').boundingBox();
    const largura = page.viewportSize()!.width;
    expect(caixa!.x).toBeGreaterThanOrEqual(0);
    expect(caixa!.x + caixa!.width).toBeLessThanOrEqual(largura);
  });
});
