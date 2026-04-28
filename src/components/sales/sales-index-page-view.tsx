import { redirect } from "next/navigation";

export function SalesPageView(): never {
  redirect("/sales/leads");
}
