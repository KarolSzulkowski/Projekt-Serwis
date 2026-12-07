import { OrderView } from "@/components/Order";
export default async function Page({ params }) {
  return <OrderView id={(await params).id} edit />;
}
