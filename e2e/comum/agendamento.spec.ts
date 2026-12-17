import { test, expect, fazerLogin, selecionarPorTexto, dataUnicaFutura, dataDaquiA, HORARIOS, toast } from '../helpers';
import type { Page } from '@playwright/test';

async function preencherAgendamento(page: Page, dados: { data: string; horario: string; barbeiro?: string }) {
  await selecionarPorTexto(page, 'Unidade', 'Unidade Centro');
  await selecionarPorTexto(page, 'Serviço', 'Corte de cabelo');
  if (dados.barbeiro) await selecionarPorTexto(page, 'Barbeiro', dados.barbeiro);
  await page.getByLabel('Data').fill(dados.data);
  await page.getByLabel('Horário').selectOption(dados.horario);
}

test.describe('Agendamento (cliente)', () => {
  test.beforeEach(async ({ page, cliente }) => {
    await fazerLogin(page, cliente);
  });

  test('"Agendar com" no card do barbeiro já pré-seleciona o barbeiro', async ({ page, cliente }) => {
    await page.goto('/barbeiros');
    await page.locator('.barbeiro__card', { hasText: 'Lucas Ferreira' })
      .getByRole('button', { name: 'Agendar com Lucas' }).click();

    await expect(page).toHaveURL('/agendar');
    await expect(page.locator('#barbeiro option:checked')).toHaveText('Lucas Ferreira');
    await expect(page.locator('.agendamento-cliente')).toContainText(`Agendando como ${cliente.nome}`);
  });

  test('"Agendar Aqui" na unidade já pré-seleciona a unidade', async ({ page }) => {
    await page.goto('/unidades');
    await page.locator('.unidade__card', { hasText: 'Unidade Pinheiros' })
      .getByRole('button', { name: 'Agendar Aqui' }).click();

    await expect(page).toHaveURL('/agendar');
    await expect(page.locator('#unidade option:checked')).toHaveText('Unidade Pinheiros');
  });

  test('serviços mostram preço e duração; data não aceita dias passados', async ({ page }) => {
    await page.goto('/agendar');
    await expect(page.locator('#servico option', { hasText: 'Corte de cabelo' })).toHaveText('Corte de cabelo — R$ 45,00 (40 min)');
    await expect(page.getByLabel('Data')).toHaveAttribute('min', dataDaquiA(0));
  });

  test('fluxo completo: agenda, aparece em "Meus Agendamentos", bloqueia o horário e cancela', async ({ page }) => {
    const data = dataUnicaFutura();
    await page.goto('/agendar');
    await preencherAgendamento(page, { data, horario: '10:00', barbeiro: 'Lucas Ferreira' });
    await page.getByLabel('Observações').fill('Teste E2E');
    await page.getByRole('button', { name: 'Confirmar Agendamento' }).click();

    await expect(toast(page)).toContainText('Agendamento confirmado com sucesso!');
    await expect(page.locator('.agendar__tab-badge')).toHaveText('1');

    // Abre a aba automaticamente com o agendamento criado
    const card = page.locator('.agendamento__card').first();
    await expect(card).toContainText('Corte de cabelo');
    await expect(card).toContainText('Lucas Ferreira');
    await expect(card).toContainText('10:00');
    await expect(card).toContainText('Unidade Centro');
    await expect(card).toContainText('R$ 45,00');
    const [ano, mes, dia] = data.split('-');
    await expect(card).toContainText(`${dia}/${mes}/${ano}`);
    await expect(card.locator('.agendamento__status')).toHaveText('Confirmado');

    // O mesmo horário aparece como indisponível para esse barbeiro
    await page.getByRole('button', { name: /Novo Agendamento/ }).click();
    await selecionarPorTexto(page, 'Barbeiro', 'Lucas Ferreira');
    await page.getByLabel('Data').fill(data);
    const opcao10 = page.locator('#horario option[value="10:00"]');
    await expect(opcao10).toHaveText('10:00 — indisponível');
    await expect(opcao10).toBeDisabled();
    // ...mas continua livre para outro barbeiro
    await selecionarPorTexto(page, 'Barbeiro', 'Mateus Oliveira');
    await page.getByLabel('Data').fill(data);
    await expect(page.locator('#horario option[value="10:00"]')).toBeEnabled();

    // Cancela
    await page.getByRole('button', { name: /Meus Agendamentos/ }).click();
    await card.getByRole('button', { name: 'Cancelar agendamento' }).click();
    await expect(toast(page)).toContainText('Agendamento cancelado.');
    await expect(card.locator('.agendamento__status')).toHaveText('Cancelado');
    await expect(card.getByRole('button', { name: 'Cancelar agendamento' })).toHaveCount(0);
    await expect(page.locator('.agendar__tab-badge')).toHaveCount(0);

    // Horário volta a ficar livre
    await page.getByRole('button', { name: /Novo Agendamento/ }).click();
    await selecionarPorTexto(page, 'Barbeiro', 'Lucas Ferreira');
    await page.getByLabel('Data').fill(data);
    await expect(page.locator('#horario option[value="10:00"]')).toHaveText('10:00');
  });

  test('agendamentos persistem após recarregar a página', async ({ page }) => {
    const data = dataUnicaFutura();
    await page.goto('/agendar');
    await preencherAgendamento(page, { data, horario: '15:00', barbeiro: 'Gabriel Santos' });
    await page.getByRole('button', { name: 'Confirmar Agendamento' }).click();
    await expect(toast(page)).toContainText('Agendamento confirmado');

    await page.reload();
    await page.getByRole('button', { name: /Meus Agendamentos/ }).click();
    await expect(page.locator('.agendamento__card', { hasText: 'Gabriel Santos' })).toContainText('15:00');
  });

  test('hoje: horários que já passaram ficam bloqueados', async ({ page }) => {
    await page.goto('/agendar');
    await selecionarPorTexto(page, 'Barbeiro', 'Rafael Souza');
    await page.getByLabel('Data').fill(dataDaquiA(0));

    const agora = new Date();
    for (const h of HORARIOS) {
      const [hora, minuto] = h.split(':').map(Number);
      const passou = hora < agora.getHours() || (hora === agora.getHours() && minuto <= agora.getMinutes());
      const opcao = page.locator(`#horario option[value="${h}"]`);
      if (passou) {
        await expect(opcao).toBeDisabled();
        await expect(opcao).toHaveText(`${h} — encerrado`);
      }
    }
  });

  test('trocar o barbeiro limpa o horário escolhido', async ({ page }) => {
    await page.goto('/agendar');
    await selecionarPorTexto(page, 'Barbeiro', 'Lucas Ferreira');
    await page.getByLabel('Data').fill(dataUnicaFutura());
    await page.getByLabel('Horário').selectOption('11:00');
    await expect(page.getByLabel('Horário')).toHaveValue('11:00');

    await selecionarPorTexto(page, 'Barbeiro', 'Mateus Oliveira');
    await expect(page.getByLabel('Horário')).toHaveValue('');
  });

  test('"Limpar Formulário" zera os campos', async ({ page }) => {
    await page.goto('/agendar');
    await preencherAgendamento(page, { data: dataUnicaFutura(), horario: '09:00', barbeiro: 'Rafael Souza' });
    await page.getByRole('button', { name: 'Limpar Formulário' }).click();
    for (const campo of ['Unidade', 'Serviço', 'Barbeiro', 'Data', 'Horário']) {
      await expect(page.getByLabel(campo, { exact: true })).toHaveValue('');
    }
  });

  test('formulário não envia sem os campos obrigatórios', async ({ page }) => {
    await page.goto('/agendar');
    await page.getByRole('button', { name: 'Confirmar Agendamento' }).click();
    const unidadeValida = await page.getByLabel('Unidade', { exact: true })
      .evaluate((el: HTMLSelectElement) => el.validity.valid);
    expect(unidadeValida).toBe(false);
    // Nada foi enviado: nenhum toast e o formulário continua na tela
    await expect(page.locator('.toast')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Confirmar Agendamento' })).toBeVisible();
  });

  test('sem agendamentos, a aba mostra mensagem de lista vazia', async ({ page }) => {
    await page.goto('/agendar');
    await page.getByRole('button', { name: /Meus Agendamentos/ }).click();
    await expect(page.locator('.agendamentos__vazio')).toContainText('Nenhum agendamento encontrado.');
  });
});
