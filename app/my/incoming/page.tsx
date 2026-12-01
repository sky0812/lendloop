import { IncomingRequests } from "@/components/incoming-requests";
import { MyLentLoans } from "@/components/my-lent-loans";

export default function Page() {
  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Incoming requests</h1>
          <p className="text-sm text-stone-500 mt-1">Neighbors asking to borrow your tools.</p>
        </div>
        <IncomingRequests />
      </section>
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Tools I have lent out</h2>
          <p className="text-sm text-stone-500 mt-1">Keep an eye on return dates.</p>
        </div>
        <MyLentLoans />
      </section>
    </div>
  );
}
