import { lerImagem, validarImagem, TAMANHO_MAXIMO_IMAGEM } from './imagem';

describe('validarImagem', () => {
  test.each(['image/png', 'image/jpeg', 'image/webp', 'image/gif'])('aceita %s', tipo => {
    expect(validarImagem({ type: tipo, size: 1000 })).toBeNull();
  });

  test.each(['image/svg+xml', 'text/html', 'application/pdf', ''])('recusa "%s"', tipo => {
    expect(validarImagem({ type: tipo, size: 1000 })).toBe('Use uma imagem PNG, JPEG, WebP ou GIF.');
  });

  test('recusa arquivo maior que 1,5 MB', () => {
    expect(validarImagem({ type: 'image/png', size: TAMANHO_MAXIMO_IMAGEM + 1 })).toBe('A imagem deve ter no máximo 1,5 MB.');
    expect(validarImagem({ type: 'image/png', size: TAMANHO_MAXIMO_IMAGEM })).toBeNull();
  });
});

describe('lerImagem', () => {
  test('lê um PNG como data URL', async () => {
    const arquivo = new File([new Uint8Array([137, 80, 78, 71])], 'foto.png', { type: 'image/png' });
    await expect(lerImagem(arquivo)).resolves.toMatch(/^data:image\/png;base64,/);
  });

  test('rejeita SVG sem ler o arquivo', async () => {
    const arquivo = new File(['<svg onload="alert(1)"/>'], 'x.svg', { type: 'image/svg+xml' });
    await expect(lerImagem(arquivo)).rejects.toThrow('Use uma imagem PNG, JPEG, WebP ou GIF.');
  });
});
