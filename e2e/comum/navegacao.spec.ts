import { test, expect, abrirMenu } from '../helpers';

test.describe('Navegação e catálogo público', () => {
  test('home carrega com cabeçalho, menu e link de login', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/.+/);
    await expect(page.getByRole('banner').getByText('Barbearia Fah Cortes')).toBeVisible();
    const menu = await abrirMenu(page);
    for (const item of ['Início', 'Barbeiros', 'Planos Fidelidade', 'Unidades', 'Produtos', 'Agendar horário', 'Fazer Login']) {
      await expect(menu.getByRole('link', { name: item })).toBeVisible();
    }
    // Visitante não vê o link da agenda interna
    await expect(menu.getByRole('link', { name: 'Agenda', exact: true, includeHidden: true })).toHaveCount(0);
  });

  test('menu leva a cada página com o título certo', async ({ page }) => {
    await page.goto('/');
    const destinos = [
      { link: 'Barbeiros', url: '/barbeiros', titulo: 'Nossos Barbeiros' },
      { link: 'Planos Fidelidade', url: '/planos', titulo: 'Planos Fidelidade' },
      { link: 'Unidades', url: '/unidades', titulo: 'Nossas Unidades' },
      { link: 'Produtos', url: '/produtos', titulo: 'Nossos Produtos' },
    ];
    for (const d of destinos) {
      await (await abrirMenu(page)).getByRole('link', { name: d.link }).click();
      await expect(page).toHaveURL(d.url);
      await expect(page.getByRole('heading', { level: 2, name: d.titulo })).toBeVisible();
    }
  });

  test('barbeiros: lista os profissionais com especialidade, curtidas e botão de agendar', async ({ page }) => {
    await page.goto('/barbeiros');
    for (const nome of ['Gabriel Santos', 'Lucas Ferreira', 'Mateus Oliveira', 'Rafael Souza']) {
      const card = page.locator('.barbeiro__card', { hasText: nome });
      await expect(card).toBeVisible();
      await expect(card.getByRole('button', { name: `Agendar com ${nome.split(' ')[0]}` })).toBeVisible();
    }
    await expect(page.locator('.barbeiro__card', { hasText: 'Lucas Ferreira' })).toContainText('Barba e bigode');
    await expect(page.locator('.barbeiro__card', { hasText: 'Lucas Ferreira' })).toContainText('curtida');
    // Visitante não vê controles de admin
    await expect(page.getByRole('button', { name: /Adicionar Barbeiro/ })).toHaveCount(0);
    await expect(page.locator('.admin-controles')).toHaveCount(0);
  });

  test('barbeiros: botão "Mais curtidos" alterna a ordenação', async ({ page }) => {
    await page.goto('/barbeiros');
    await page.getByRole('button', { name: 'Mais curtidos' }).click();
    await expect(page.getByRole('button', { name: 'Ordem padrão' })).toBeVisible();

    const curtidas = await page.locator('.barbeiro__card .barbeiro__nota').allTextContents();
    const numeros = curtidas.map(Number);
    expect(numeros).toEqual([...numeros].sort((a, b) => b - a));
  });

  test('planos: Bronze, Prata e Ouro com preço e benefícios', async ({ page }) => {
    await page.goto('/planos');
    for (const plano of ['Bronze', 'Prata', 'Ouro']) {
      const card = page.locator(`.plano__card--${plano.toLowerCase()}`);
      await expect(card).toBeVisible();
      await expect(card.getByRole('heading', { name: plano })).toBeVisible();
      await expect(card.locator('.plano__preco')).toHaveText(/^R\$ \d+,\d{2}\/mês$/);
      expect(await card.locator('.plano__item').count()).toBeGreaterThan(0);
    }
    await expect(page.locator('.plano__card--ouro')).toContainText('Bebida cortesia');
  });

  test('planos: "Assinar" leva ao agendamento (pede login para visitante)', async ({ page }) => {
    await page.goto('/planos');
    await page.getByRole('button', { name: 'Assinar Plano Prata' }).click();
    await expect(page).toHaveURL('/login');
  });

  test('produtos: lista com preço em reais e carrinho mostra aviso', async ({ page }) => {
    await page.goto('/produtos');
    const card = page.locator('.produto__card', { hasText: 'Pomada modeladora' });
    await expect(card).toBeVisible();
    await expect(card.locator('.produto__preco-atual')).toHaveText('R$ 39,90');
    await card.getByRole('button', { name: /Adicionar ao Carrinho/ }).click();
    await expect(page.locator('.toast__container')).toContainText('"Pomada modeladora" adicionado ao carrinho!');
  });

  test('unidades: endereço, telefone, horário, mapa e link para o Google Maps', async ({ page }) => {
    await page.goto('/unidades');
    const card = page.locator('.unidade__card', { hasText: 'Unidade Centro' });
    await expect(card).toContainText('Av. Paulista, 1000');
    await expect(card).toContainText('(11) 3333-1000');
    await expect(card).toContainText('Seg a Sáb, 9h às 20h');
    await expect(card.locator('iframe.unidade__mapa')).toHaveAttribute('src', /maps\.google\.com.*Paulista/);

    const linkMapa = card.getByRole('link', { name: /Ver no Mapa/ });
    await expect(linkMapa).toHaveAttribute('href', /google\.com\/maps\/search.*Paulista/);
    await expect(linkMapa).toHaveAttribute('target', '_blank');
  });

  test('rota inexistente mostra a página 404 e volta ao início', async ({ page }) => {
    await page.goto('/pagina-que-nao-existe');
    await expect(page.getByRole('heading', { name: '404' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible();
    await page.getByRole('link', { name: 'Voltar ao início' }).click();
    await expect(page).toHaveURL('/');
  });

  test('acesso direto a uma rota interna funciona (SPA)', async ({ page }) => {
    const resposta = await page.goto('/unidades');
    expect(resposta?.ok()).toBe(true);
    await expect(page.getByRole('heading', { level: 2, name: 'Nossas Unidades' })).toBeVisible();
  });
});
