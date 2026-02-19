export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="max-w-5xl mx-auto p-10">
      {children}
    </main>
  );
}
