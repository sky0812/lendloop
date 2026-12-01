import { IncomingRequests } from "@/components/incoming-requests";
import { MyLentLoans } from "@/components/my-lent-loans";

export default function Page() {
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">Incoming requests</h1>
        <IncomingRequests />
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">Tools I have lent out</h2>
        <MyLentLoans />
      </section>
    </div>
  );
}
