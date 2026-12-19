import { Suspense } from "react";
import { NavView, TeacherNav } from "@/components/guru/nav";

/** Halaman guru: sidebar di desktop, bilah bawah di HP. --nav-b / --nav-l menggeser Shell dan BottomAction. */
export default function GuruLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-nav="guru"
      className="[--nav-b:calc(4.5rem+env(safe-area-inset-bottom))] [--nav-l:0px] md:pl-64 md:[--nav-b:0px] md:[--nav-l:16rem]"
    >
      <Suspense fallback={<NavView path="" />}>
        <TeacherNav />
      </Suspense>
      {children}
    </div>
  );
}
