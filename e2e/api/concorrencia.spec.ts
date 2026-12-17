import { test, expect, fazerLogin, abrirMenu, toast, selecionarPorTexto, registrarViaApi, tokenViaApi, agendarViaApi, dataUnicaFutura } from '../helpers';

test.describe('Regras que só o back-end garante (API real)', () => {
  test('duas pessoas no mesmo horário: a segunda recebe o erro 409 do servidor', async ({ page, request, cliente }) => {
    const data = dataUnicaFutura();
    await fazerLogin(page, cliente);
    await page.goto('/agendar');
    await selecionarPorTexto(page, 'Unidade', 'Unidade Centro');
    await selecionarPorTexto(page, 'Serviço', 'Corte de cabelo');
    await selecionarPorTexto(page, 'Barbeiro', 'Mateus Oliveira');
    await page.getByLabel('Data').fill(data);
    await page.getByLabel('Horário').selectOption('18:00');

    // Enquanto o formulário está aberto, outra pessoa reserva o mesmo horário
    const outra = await registrarViaApi(request);
    await agendarViaApi(request, await tokenViaApi(request, outra), {
      barbeiro: 'Mateus Oliveira', servico: 'Corte de cabelo', data, horario: '18:00',
    });

    await page.getByRole('button', { name: 'Confirmar Agendamento' }).click();
    await expect(toast(page)).toContainText('O barbeiro já tem um agendamento neste horário');
    // A lista de horários é atualizada após o erro
    await expect(page.locator('#horario option[value="18:00"]')).toHaveText('18:00 — indisponível');
  });

  test('token rejeitado pelo servidor desloga a pessoa automaticamente', async ({ page, cliente }) => {
    await fazerLogin(page, cliente);

    // Token com formato válido e expiração futura, mas assinatura falsa
    await page.evaluate(() => {
      const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
      const falso = `${b64({ alg: 'HS256' })}.${b64({ sub: 'x@x.com', exp: Math.floor(Date.now() / 1000) + 3600 })}.assinatura`;
      localStorage.setItem('fahcortes_token', falso);
    });
    await page.goto('/agendar');
    await expect((await abrirMenu(page)).getByRole('link', { name: 'Fazer Login' })).toBeVisible();
  });
});
