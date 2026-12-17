/**
 * Aplica máscara de telefone:
 * - fixo (10 dígitos):   (XX) XXXX-XXXX
 * - celular (11 dígitos): (XX) XXXXX-XXXX
 */
export function mascaraTelefone(valor: string): string {
  const digits = valor.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

/**
 * Valida telefone fixo (XX) XXXX-XXXX ou celular (XX) XXXXX-XXXX.
 * Mesma regra do RegisterRequestDTO no back-end.
 */
export function validarTelefone(telefone: string): boolean {
  return /^\(\d{2}\) \d{4,5}-\d{4}$/.test(telefone);
}

/**
 * Valida se o e-mail tem formato válido
 */
export function validarEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Valida força da senha:
 * - Mínimo 8 caracteres
 * - Pelo menos 1 letra
 * - Pelo menos 1 número
 */
export function validarSenha(senha: string): string | null {
  if (senha.length < 8) return 'A senha deve ter no mínimo 8 caracteres.';
  if (!/[a-zA-Z]/.test(senha)) return 'A senha deve conter pelo menos uma letra.';
  if (!/[0-9]/.test(senha)) return 'A senha deve conter pelo menos um número.';
  return null;
}

/**
 * Aplica máscara de preço: apenas dígitos e vírgula (ex: 52,90)
 * Limita a 2 casas decimais após a vírgula
 */
export function mascaraPreco(valor: string): string {
  const semEspeciais = valor.replace(/[^\d,]/g, '');
  const virgula = semEspeciais.indexOf(',');
  if (virgula === -1) return semEspeciais;
  const inteiro = semEspeciais.slice(0, virgula);
  const decimal = semEspeciais.slice(virgula + 1).replace(/,/g, '').slice(0, 2);
  return `${inteiro},${decimal}`;
}
