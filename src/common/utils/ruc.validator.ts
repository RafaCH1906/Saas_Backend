/**
 * Valida RUC peruano de persona jurídica (11 dígitos, prefijo 10 o 20).
 */
export function isValidPeruvianRuc(ruc: string): boolean {
  if (!/^\d{11}$/.test(ruc)) {
    return false;
  }

  if (!ruc.startsWith('10') && !ruc.startsWith('20')) {
    return false;
  }

  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  let sum = 0;

  for (let i = 0; i < 10; i++) {
    sum += parseInt(ruc[i], 10) * weights[i];
  }

  const remainder = 11 - (sum % 11);
  const checkDigit = remainder === 10 ? 0 : remainder === 11 ? 1 : remainder;

  return checkDigit === parseInt(ruc[10], 10);
}
