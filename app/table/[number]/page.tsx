import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import MenuOrder from "@/components/MenuOrder";

export const dynamic = "force-dynamic";

export default async function TablePage({ params }: { params: { number: string } }) {
  const number = Number(params.number);
  if (!Number.isInteger(number)) notFound();

  const table = await prisma.restaurantTable.findUnique({ where: { number } });
  if (!table) notFound();

  const menu = await prisma.menuItem.findMany({
    where: { available: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  return <MenuOrder tableNumber={number} menu={menu} />;
}
