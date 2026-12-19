/** Tindakan halaman. Di ponsel menempel di bawah dan menggantikan menu bawah (lihat BottomNav). */
export function ActionBar({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-action-bar
      className="fixed inset-x-0 bottom-0 z-10 flex flex-col gap-3 border-t bg-background px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:static md:border-0 md:p-0"
    >
      {children}
    </div>
  );
}
