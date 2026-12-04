const form = document.querySelector("#page-calculator");
const result = document.querySelector("#calculator-result");
const fields = [form.elements.words, form.elements.pageSize];
const numberFormat = new Intl.NumberFormat(document.documentElement.lang, {
  maximumFractionDigits: 6,
});

function wholeNumber(input) {
  const digits = input.value.trim().replace(/[٠-٩۰-۹]/g, (digit) => {
    return String(digit.charCodeAt(0) & 15);
  });
  const normalized = /^\d{1,3}([,٬\u0020\u00a0\u202f])\d{3}(?:\1\d{3})*$/.test(digits)
    ? digits.replace(/\D/g, "")
    : digits;
  return /^\d+$/.test(normalized) ? Number(normalized) : NaN;
}

function calculate() {
  result.hidden = true;
  const amounts = fields.map(wholeNumber);
  fields.forEach((input, index) => {
    const value = amounts[index];
    const valid = Number.isSafeInteger(value) && value >= Number(input.dataset.min)
      && value <= 1_000_000_000;
    input.setCustomValidity(valid ? "" : input.dataset.error);
  });
  if (!form.reportValidity()) return;

  const [words, pageSize] = amounts;
  const quotient = words / pageSize;
  const divisorForDisplay = pageSize / gcd(words, pageSize);
  const approximate = 1_000_000 % divisorForDisplay !== 0;
  result.querySelector("[data-fraction]").textContent =
    (approximate ? "≈ " : "") + numberFormat.format(quotient);
  result.querySelector("[data-rounded]").textContent =
    numberFormat.format(Math.floor((words + pageSize - 1) / pageSize));
  result.hidden = false;
}

function gcd(a, b) {
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  calculate();
});
form.addEventListener("input", () => {
  fields.forEach((input) => input.setCustomValidity(""));
  result.hidden = true;
});
form.hidden = false;
calculate();
