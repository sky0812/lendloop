import { MyRequests } from "@/components/my-requests";
import { MyBorrowedLoans } from "@/components/my-borrowed-loans";

export default function Page() {
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">My requests</h1>
        <MyRequests />
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Tools I have borrowed</h2>
        <MyBorrowedLoans />
      </section>
    </div>
  );
}
