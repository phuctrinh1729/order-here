import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const TABLE_COUNT = 8;

const sampleMenu = [
  { name: "Phở bò tái", price: 55000, category: "Món chính" },
  { name: "Phở gà", price: 50000, category: "Món chính" },
  { name: "Bún chả Hà Nội", price: 60000, category: "Món chính" },
  { name: "Cơm sườn nướng", price: 65000, category: "Món chính" },
  { name: "Gỏi cuốn (2 cuốn)", price: 30000, category: "Khai vị" },
  { name: "Chả giò", price: 40000, category: "Khai vị" },
  { name: "Trà đá", price: 5000, category: "Đồ uống" },
  { name: "Cà phê sữa đá", price: 25000, category: "Đồ uống" },
  { name: "Nước suối", price: 10000, category: "Đồ uống" },
];

async function main() {
  for (let n = 1; n <= TABLE_COUNT; n++) {
    await prisma.restaurantTable.upsert({
      where: { number: n },
      update: {},
      create: { number: n },
    });
  }

  // Chỉ seed menu khi database còn trống, tránh nhân đôi món khi chạy lại
  const count = await prisma.menuItem.count();
  if (count === 0) {
    await prisma.menuItem.createMany({ data: sampleMenu });
    console.log(`Đã thêm ${sampleMenu.length} món mẫu`);
  } else {
    console.log("Menu đã có dữ liệu, bỏ qua seed món");
  }

  console.log(`Đã chuẩn bị ${TABLE_COUNT} bàn (số 1 - ${TABLE_COUNT})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
