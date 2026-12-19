import { useParams } from "next/navigation";

/** Id dari alamat, atau `null` bila bukan bilangan. Perlu <Suspense> di halaman pemakainya. */
export function useIdParam(): number | null {
  const { id } = useParams<{ id: string }>();
  return /^\d+$/.test(id) ? Number(id) : null;
}
