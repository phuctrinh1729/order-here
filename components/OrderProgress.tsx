const STEPS = ["Đã nhận", "Đang làm", "Đã xong"];

export default function OrderProgress({ status }: { status: string }) {
  const current =
    status === "DONE" || status === "PAID" ? 2 : status === "PREPARING" ? 1 : 0;

  return (
    <div>
      <div className="flex gap-1">
        {STEPS.map((label, i) => (
          <div key={label} className="flex-1">
            <div
              className={`h-1.5 rounded-full ${
                i <= current ? "bg-green-500" : "bg-gray-200"
              }`}
            />
            <p
              className={`mt-1 text-[11px] ${
                i === current ? "font-semibold text-gray-900" : "text-gray-400"
              }`}
            >
              {label}
            </p>
          </div>
        ))}
      </div>
      {current === 2 && (
        <p className="mt-2 text-xs text-green-700">
          Món đã sẵn sàng, nhân viên sẽ mang ra bàn.
        </p>
      )}
    </div>
  );
}
