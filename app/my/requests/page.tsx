import { MyRequests } from "@/components/my-requests";
import { MyBorrowedLoans } from "@/components/my-borrowed-loans";

export default function Page() {
  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My requests</h1>
          <p className="text-sm text-stone-500 mt-1">Borrow requests you have sent.</p>
        </div>
        <MyRequests />
      </section>
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Tools I have borrowed</h2>
          <p className="text-sm text-stone-500 mt-1">Active, overdue, and returned loans.</p>
        </div>
        <MyBorrowedLoans />
      </section>
    </div>
  );
}
