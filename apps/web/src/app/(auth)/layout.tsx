import { GuestOnly } from "@/components/auth/auth-gate";
import { MarawaRibbon } from "@/components/marawa-ribbon";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <GuestOnly>
      <main className="mx-auto flex w-full max-w-md flex-col gap-7 px-6 pb-10">
        <div className="flex gap-4 md:mb-6">
          <MarawaRibbon />
          <span className="pt-8 text-lg font-semibold">Pasambahan AI</span>
        </div>
        {children}
      </main>
    </GuestOnly>
  );
}
