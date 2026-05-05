export const CURRENCY_SYMBOLS: Record<string, string> = {
  UAH: "₴",
  USD: "$",
  EUR: "€",
  GBP: "£",
  PLN: "zł",
};

export const formatMoney = (amount: number | string | null | undefined, currencyCode: string = "USD"): string => {
  const symbol = CURRENCY_SYMBOLS[currencyCode] || currencyCode;
  const n = Number(amount ?? 0);
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(isNaN(n) ? 0 : n);
  return `${symbol} ${formatted}`;
};

export const currencySymbol = (code: string = "USD") => CURRENCY_SYMBOLS[code] || code;
