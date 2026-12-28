/** A made-up example: a third to the firm, sample costs and bills, the rest to the client.
 * Costs and bills grow more slowly than the amount, as they usually do. @param {number} sum */
export function share(sum) {
  const fee = Math.round(sum / 3);
  const costs = Math.round((sum * 0.04 + 1200) / 100) * 100;
  const medical = Math.round((sum * 0.16 + 1500) / 100) * 100;
  return { fee, costs, medical, you: sum - fee - costs - medical };
}
