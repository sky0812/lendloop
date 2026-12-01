import { NewToolForm } from "@/components/new-tool-form";
import { Card, CardBody } from "@/components/ui/card";

export default function NewListingPage() {
  return (
    <div className="flex flex-col gap-6 max-w-xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">List a tool</h1>
        <p className="text-sm text-stone-500 mt-1">Share something you own with the neighborhood.</p>
      </div>
      <Card>
        <CardBody>
          <NewToolForm />
        </CardBody>
      </Card>
    </div>
  );
}
