import { ActionItemsList } from "@/components/action-items-list";

export default function ActionsPage() {
  return (
    <main className="min-h-screen bg-neutral-50 px-4 py-6 dark:bg-neutral-950 sm:px-6 lg:px-10 lg:py-10">
      <div className="mx-auto max-w-7xl">
        <ActionItemsList />
      </div>
    </main>
  );
}
