import { OrderView } from "@/components/Order";
export default async function Page({ params, searchParams }) {
  return (
    <OrderView
      id={(await params).id}
      saved={(await searchParams).zapisano === "1"}
    />
  );
}
