
export function isValidKvnr(kvnr) {
  if (typeof kvnr !== "string") return false;

  const cleaned = kvnr.trim().toUpperCase();

  // Format: 1 Buchstabe (A-Z) gefolgt von 9 Ziffern (0-9)
  if (!/^[A-Z][0-9]{9}$/.test(cleaned)) {
    return false;
  }

  const letter = cleaned[0];
  const bodyDigits = cleaned.slice(1, 9); // Stellen 2 bis 9
  const checkDigit = Number(cleaned[9]); // Stelle 10 (Prüfziffer)

  // Buchstabe in zweistellige Zahl umwandeln (A = 01, B = 02, ..., Z = 26)
  const letterCode = String(letter.charCodeAt(0) - 64).padStart(2, "0");

  // Ergibt 10 Ziffern (2 Stellen Buchstabe + 8 Ziffern)
  const digitsForCalc = letterCode + bodyDigits;

  // Gewichte abwechselnd 1 und 2 von links nach rechts
  const weights = [1, 2, 1, 2, 1, 2, 1, 2, 1, 2];

  let sum = 0;
  for (let i = 0; i < digitsForCalc.length; i++) {
    const product = Number(digitsForCalc[i]) * weights[i];
    // Quersumme des Produkts bilden
    const crossSum = Math.floor(product / 10) + (product % 10);
    sum += crossSum;
  }

  const expectedCheckDigit = sum % 10;
  return expectedCheckDigit === checkDigit;
}

// Beispiel:
// console.log(isValidKvnr("A000500015")); // true (aus GKV-Rechenbeispiel