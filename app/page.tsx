import { DashboardShell } from "@/components/dashboard-shell";
import { getAllPOs, getGbInventory } from "@/lib/mock-data";

export default function HomePage() {
  const data = getAllPOs();
  const gb = getGbInventory(data.modelo);
  return (
    <main className="min-h-screen bg-neutral-50 px-4 py-6 dark:bg-neutral-950 sm:px-6 lg:px-10 lg:py-10">
      <div className="mx-auto max-w-7xl">
        <DashboardShell data={data} gb={gb} />
        <footer className="mt-10 text-xs text-neutral-400">
          Data shown is mock raw-PO data for prototyping. Replace
          <code className="mx-1 rounded bg-neutral-100 px-1 py-0.5 dark:bg-neutral-800">
            lib/mock-data.ts
          </code>
          with a real adapter to wire production sources.
        </footer>
      </div>
    </main>
  );
}
