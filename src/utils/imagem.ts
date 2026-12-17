/** Tipos aceitos pelo back-end (ImagemValida). SVG fica de fora: pode carregar script. */
export const TIPOS_IMAGEM_ACEITOS = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

/** O back-end aceita até 2.000.000 caracteres; em base64 isso dá ~1,5 MB de arquivo. */
export const TAMANHO_MAXIMO_IMAGEM = 1.5 * 1024 * 1024;

/** Valor para o atributo `accept` do input de arquivo. */
export const ACCEPT_IMAGEM = TIPOS_IMAGEM_ACEITOS.join(',');

/** Devolve a mensagem de erro do arquivo, ou null se ele for válido. */
export function validarImagem(arquivo: { type: string; size: number }): string | null {
  if (!TIPOS_IMAGEM_ACEITOS.includes(arquivo.type)) {
    return 'Use uma imagem PNG, JPEG, WebP ou GIF.';
  }
  if (arquivo.size > TAMANHO_MAXIMO_IMAGEM) {
    return 'A imagem deve ter no máximo 1,5 MB.';
  }
  return null;
}

/** Lê o arquivo como data URL (base64) depois de validar tipo e tamanho. */
export function lerImagem(arquivo: File): Promise<string> {
  const erro = validarImagem(arquivo);
  if (erro) {
    return Promise.reject(new Error(erro));
  }
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(leitor.result as string);
    leitor.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    leitor.readAsDataURL(arquivo);
  });
}
