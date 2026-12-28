import { fuelPages } from "../../config/growth";
import { regionalAmount, regionalDateRange, regionalFuelForSlot, regionalLabel, regionalNotices } from "../../config/regionalNotices";

export default function AlbanianFuelLinks({ current }: { current?: string }) {
  const row = regionalNotices("AL")[0];
  return <nav className="ksTopics" lang="sq" aria-label="Çmimet sipas karburantit në Shqipëri">
    {fuelPages.filter(page => page.path !== current).map(page => {
      const fuel = regionalFuelForSlot(row, page.slot);
      const amount = fuel && row.prices[fuel];
      return <a key={page.path} href={page.path}>{page.title} →
        {amount && <small>{regionalAmount(amount, row.currency, "sq")}/L<br />{regionalLabel(row, "sq")}, {regionalDateRange(row, "sq")}</small>}
      </a>;
    })}
  </nav>;
}
