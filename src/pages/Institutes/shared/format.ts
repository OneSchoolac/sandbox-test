const formatNumber = new Intl.NumberFormat("en-US").format;

/** "1 class", "12 students", "3 classes". */
export const plural = (count: number, word: string) =>
  `${formatNumber(count)} ${
    count === 1 ? word : /(s|sh|ch|x)$/.test(word) ? `${word}es` : `${word}s`
  }`;
