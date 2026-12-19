export default function Home() {
  return (
    <main className="mx-auto max-w-md p-6 text-center">
      <p className="text-gray-600">Vui lòng quét mã QR trên bàn để gọi món.</p>
    </main>
  );
}

// import Link from "next/link";

// export default function Home() {
//   return (
//     <main className="mx-auto max-w-md p-6">
//       <h1 className="mb-4 text-2xl font-bold">Hệ thống gọi món</h1>
//       <ul className="space-y-3">
//         <li>
//           <Link href="/table/1" className="text-orange-600 underline">
//             Menu cho khách, bàn 1
//           </Link>{" "}
//           <span className="text-sm text-gray-500">
//             (QR của bàn trỏ về đường dẫn này)
//           </span>
//         </li>
//         <li>
//           <Link href="/kitchen" className="text-orange-600 underline">
//             Màn hình bếp
//           </Link>
//         </li>
//         <li>
//           <Link href="/admin" className="text-orange-600 underline">
//             Quản lý thực đơn
//           </Link>
//         </li>
//         <li>
//           <Link href="/cashier" className="text-orange-600 underline">
//             Thu ngân
//           </Link>
//         </li>
//       </ul>
//     </main>
//   );
// }
