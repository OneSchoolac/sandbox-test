const takaFormatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** Bangladeshi Taka with lakh grouping: 342500 → "৳3,42,500". */
export const formatTaka = (amount: number) => `৳${takaFormatter.format(amount)}`;
