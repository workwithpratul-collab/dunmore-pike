// How an example amount is shared, in the order it is paid.
import { need } from "./dom.js";
import { roll } from "./feel.js";
import { share } from "../domain/fees.js";

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
export function startSplit() {
  const root = need("#split");
  const input = /** @type {HTMLInputElement} */ (need("#amount", root));
  const show = () => {
    const sum = Number(input.value) * 1000;
    const s = share(sum);
    roll(need(".split-sum", root), money.format(sum));
    input.setAttribute("aria-valuetext", money.format(sum));
    input.style.setProperty("--at", `${((Number(input.value) - 10) / 290) * 100}%`);
    for (const [k, v] of Object.entries(s)) {
      roll(need(`[data-part="${k}"]`, root), money.format(v));
      need(`.split-bar .${k}`, root).style.flexGrow = String(v / sum);
    }
  };
  input.addEventListener("input", show);
  show();
}
