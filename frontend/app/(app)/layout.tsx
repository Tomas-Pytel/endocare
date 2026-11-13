import { Header } from "@/components/common/header";
import { Sidebar } from "@/components/common/sidebar";
import { AuthGate } from "@/components/common/auth-gate";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <div className="h-screen w-screen flex flex-col bg-background overflow-hidden">
        <Header />
        <div className="flex-1 flex overflow-hidden">
          <Sidebar />
          <main className="flex-1 overflow-y-auto p-5 md:p-7">
            <div className="max-w-7xl mx-auto pb-10">{children}</div>
          </main>
        </div>
      </div>
    </AuthGate>
  );
}
