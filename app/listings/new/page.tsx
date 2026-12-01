import { NewToolForm } from "@/components/new-tool-form";

export default function NewListingPage() {
  return (
    <div className="flex flex-col gap-6 max-w-md">
      <h1 className="text-2xl font-semibold">List a tool</h1>
      <NewToolForm />
    </div>
  );
}
