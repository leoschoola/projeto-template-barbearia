import { test, expect, fazerLogin, abrirMenu } from '../helpers';

function emailUnico(): string {
  return `novo.${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}@teste.com`;
}

test.describe('Autenticação', () => {
  test('login mostra o nome no cabeçalho e logout volta ao estado de visitante', async ({ page, cliente }) => {
    await fazerLogin(page, cliente);
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('banner')).toContainText(`Olá, ${cliente.nome}`);

    await (await abrirMenu(page)).getByRole('button', { name: 'Sair' }).click();
    await expect((await abrirMenu(page)).getByRole('link', { name: 'Fazer Login' })).toBeVisible();
    await expect(page.getByRole('banner')).not.toContainText('Olá,');
  });

  test('sessão continua após recarregar a página', async ({ page, cliente }) => {
    await fazerLogin(page, cliente);
    await page.reload();
    await expect(page.getByRole('banner')).toContainText(`Olá, ${cliente.nome}`);
  });

  test('senha errada mostra erro e quantas tentativas restam', async ({ page, cliente }) => {
    await page.goto('/login');
    await page.getByLabel('E-mail').fill(cliente.email);
    await page.getByLabel('Senha').fill('senhaErrada1');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.locator('.login-erro')).toHaveText('Email ou senha inválidos. 4 tentativas restantes.');
    await expect(page).toHaveURL('/login');
  });

  test('após 5 tentativas erradas o formulário é bloqueado temporariamente', async ({ page, cliente }) => {
    await page.goto('/login');
    await page.getByLabel('E-mail').fill(cliente.email);
    for (let i = 0; i < 5; i++) {
      await page.getByLabel('Senha').fill(`errada${i}xx`);
      await page.getByRole('button', { name: 'Entrar' }).click();
      await expect(page.getByRole('button', { name: /Entrar|Aguarde/ })).toBeEnabled({ enabled: i < 4 });
    }
    await expect(page.locator('.login-erro')).toContainText('Muitas tentativas');
    await expect(page.getByRole('button', { name: /Aguarde \d+s/ })).toBeDisabled();
    await expect(page.getByLabel('E-mail')).toBeDisabled();
  });

  test('email inválido é barrado antes de chamar o servidor', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('E-mail').fill('sem-arroba.com');
    await page.getByLabel('Senha').fill('qualquer123');
    // type=email do navegador barraria o envio; o submit é forçado para testar a validação do app
    await page.locator('form.login-form').evaluate((f: HTMLFormElement) => f.noValidate = true);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.locator('.login-campo-erro')).toHaveText('Informe um e-mail válido.');
  });

  test('rota privada /agendar manda para o login e volta depois de entrar', async ({ page, cliente }) => {
    await page.goto('/agendar');
    await expect(page).toHaveURL('/login');

    await page.getByLabel('E-mail').fill(cliente.email);
    await page.getByLabel('Senha').fill(cliente.senha);
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page).toHaveURL('/agendar');
    await expect(page.getByRole('heading', { name: 'Agendar Horário' })).toBeVisible();
  });

  test('cliente não acessa a agenda da barbearia', async ({ page, cliente }) => {
    await fazerLogin(page, cliente);
    await expect((await abrirMenu(page)).getByRole('link', { name: 'Agenda', exact: true, includeHidden: true })).toHaveCount(0);
    await page.goto('/agendamentos');
    await expect(page).toHaveURL('/');
  });

  test('cadastro cria a conta e permite entrar com ela', async ({ page }) => {
    const conta = { nome: 'Maria Teste', email: emailUnico(), senha: 'segura123' };

    await page.goto('/login');
    await page.getByRole('link', { name: 'Cadastre-se' }).click();
    await expect(page).toHaveURL('/cadastro');
    // Não existe mais escolha de perfil no cadastro público
    await expect(page.getByLabel('Perfil')).toHaveCount(0);

    await page.getByLabel('Nome').fill(conta.nome);
    await page.getByLabel('E-mail').fill(conta.email);
    await page.getByLabel('Senha').fill(conta.senha);
    await page.getByRole('button', { name: 'Criar Conta' }).click();
    await expect(page.locator('.login-sucesso')).toContainText('Conta criada com sucesso');
    await expect(page).toHaveURL('/login', { timeout: 5_000 });

    await fazerLogin(page, conta);
    await expect(page.getByRole('banner')).toContainText('Olá, Maria Teste');
  });

  test('cadastro com email já usado mostra a mensagem do servidor', async ({ page, cliente }) => {
    await page.goto('/cadastro');
    await page.getByLabel('Nome').fill('Repetido');
    await page.getByLabel('E-mail').fill(cliente.email.toUpperCase());
    await page.getByLabel('Senha').fill('outra1234');
    await page.getByRole('button', { name: 'Criar Conta' }).click();
    await expect(page.locator('.login-erro')).toHaveText('Email já está em uso');
  });

  test('cadastro valida força da senha', async ({ page }) => {
    await page.goto('/cadastro');
    await page.getByLabel('Nome').fill('Fraca');
    await page.getByLabel('E-mail').fill(emailUnico());

    await page.getByLabel('Senha').fill('abc12');
    await page.getByRole('button', { name: 'Criar Conta' }).click();
    await expect(page.locator('.login-campo-erro')).toHaveText('A senha deve ter no mínimo 8 caracteres.');

    await page.getByLabel('Senha').fill('somenteletras');
    await page.getByRole('button', { name: 'Criar Conta' }).click();
    await expect(page.locator('.login-campo-erro')).toHaveText('A senha deve conter pelo menos um número.');
  });
});
