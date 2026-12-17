import { test, expect, fazerLogin, CONTA_DEMO } from '../helpers';

/**
 * Cabeçalhos de segurança só existem no site de produção (vercel.json), não no servidor
 * de desenvolvimento. Rodam quando E2E_DEMO_URL aponta para o build de produção ou para a Vercel.
 */
test.describe('Segurança do site publicado', () => {
  test.skip(!process.env.E2E_DEMO_URL, 'rode com E2E_DEMO_URL apontando para o build de produção');

  test('responde com CSP e demais cabeçalhos de segurança', async ({ request, baseURL }) => {
    const resposta = await request.get(`${baseURL}/barbeiros`);
    const h = resposta.headers();

    expect(h['content-security-policy']).toContain("script-src 'self'");
    expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(h['content-security-policy']).toContain("object-src 'none'");
    expect(h['x-frame-options']).toBe('DENY');
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(h['permissions-policy']).toContain('camera=()');
  });

  test('build não tem script inline nem source maps publicados', async ({ request, baseURL }) => {
    const html = await (await request.get(`${baseURL}/`)).text();
    expect(html).not.toMatch(/<script>(?!\s*<\/script>)/); // nenhum <script> com código inline
    const scriptPrincipal = html.match(/static\/js\/main\.[a-z0-9]+\.js/)?.[0];
    expect(scriptPrincipal).toBeTruthy();
    const mapa = await request.get(`${baseURL}/${scriptPrincipal}.map`);
    expect(mapa.headers()['content-type'] ?? '').not.toContain('application/json');
  });

  test('ícones do CDN carregam com SRI válido e a CSP não bloqueia nada no fluxo principal', async ({ page }) => {
    // O fixture semErrosNaPagina falha o teste se o navegador registrar bloqueio de CSP ou SRI.
    await page.goto('/unidades');
    await expect(page.locator('.unidade__card').first()).toBeVisible();
    const iconeCarregado = await page.locator('.fa-solid').first().evaluate(el =>
      getComputedStyle(el, '::before').fontFamily.includes('Font Awesome'));
    expect(iconeCarregado).toBe(true);

    await fazerLogin(page, CONTA_DEMO);
    await page.goto('/agendar');
    await expect(page.getByRole('heading', { name: 'Agendar Horário' })).toBeVisible();
  });
});
