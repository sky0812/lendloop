import { MyListings } from "@/components/my-listings";

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">My listings</h1>
      <MyListings />
    </div>
  );
}
