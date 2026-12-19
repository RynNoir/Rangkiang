import { RequireAuth } from "@/components/auth/auth-gate";
import { BottomNav, SideNav } from "@/components/layout/app-nav";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <RequireAuth>
      <div className="md:flex">
        <SideNav />
        <main className="min-w-0 flex-1 px-6 pb-28 md:px-12 md:pt-14 md:pb-14 lg:px-16">
          <div className="mx-auto flex max-w-[960px] flex-col gap-5.5 md:gap-11">{children}</div>
        </main>
        <BottomNav />
      </div>
    </RequireAuth>
  );
}
