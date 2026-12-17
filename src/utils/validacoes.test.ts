import { mascaraPreco, mascaraTelefone, validarEmail, validarSenha, validarTelefone } from './validacoes';

describe('mascaraTelefone', () => {
  test.each([
    ['', ''],
    ['1', '(1'],
    ['11', '(11'],
    ['113333', '(11) 3333'],
    ['1133331000', '(11) 3333-1000'],      // fixo, 10 dígitos
    ['11987654321', '(11) 98765-4321'],    // celular, 11 dígitos
    ['(11) 98765-4321999', '(11) 98765-4321'], // ignora excesso
    ['11a98b765c4321', '(11) 98765-4321'], // ignora letras
  ])('"%s" -> "%s"', (entrada, esperado) => {
    expect(mascaraTelefone(entrada)).toBe(esperado);
  });
});

describe('validarTelefone', () => {
  test('aceita fixo e celular formatados', () => {
    expect(validarTelefone('(11) 3333-1000')).toBe(true);
    expect(validarTelefone('(11) 98765-4321')).toBe(true);
  });

  test('recusa formatos incompletos ou sem máscara', () => {
    expect(validarTelefone('11987654321')).toBe(false);
    expect(validarTelefone('(11) 9876-543')).toBe(false);
    expect(validarTelefone('')).toBe(false);
  });
});

describe('validarEmail', () => {
  test('aceita email válido, inclusive com espaços nas pontas', () => {
    expect(validarEmail('cliente@fahcortes.com')).toBe(true);
    expect(validarEmail('  cliente@fahcortes.com  ')).toBe(true);
  });

  test.each(['', 'cliente', 'cliente@', 'cliente@fahcortes', 'a b@c.com'])('recusa "%s"', email => {
    expect(validarEmail(email)).toBe(false);
  });
});

describe('validarSenha', () => {
  test('senha forte não tem erro', () => {
    expect(validarSenha('senha123')).toBeNull();
  });

  test('exige 8 caracteres, letra e número', () => {
    expect(validarSenha('abc123')).toMatch(/8 caracteres/);
    expect(validarSenha('12345678')).toMatch(/letra/);
    expect(validarSenha('abcdefgh')).toMatch(/número/);
  });
});

describe('mascaraPreco', () => {
  test.each([
    ['52', '52'],
    ['52,9', '52,9'],
    ['52,905', '52,90'],      // no máximo 2 casas
    ['R$ 52,90', '52,90'],    // remove símbolos
    ['5,2,9', '5,29'],        // só a primeira vírgula conta
  ])('"%s" -> "%s"', (entrada, esperado) => {
    expect(mascaraPreco(entrada)).toBe(esperado);
  });
});
