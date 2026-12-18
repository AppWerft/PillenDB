export function isValidPzn(pzn) {
  if (!/^\d{8}$/.test(pzn)) {
    return false;
  }

  const digits = pzn.split("").map(Number);

  const sum = digits
    .slice(0, 7)
    .reduce((total, digit, index) => {
      return total + digit * (index + 1);
    }, 0);

  const checkDigit = sum % 11;

  return checkDigit < 10 && checkDigit === digits[7];
}