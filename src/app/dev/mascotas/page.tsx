import { notFound } from "next/navigation";
import { PetGallery } from "@/components/PetGallery";

export const metadata = { title: "Galería de mascotas" };

/** Solo para desarrollo: en producción esta dirección no existe. */
export default function GalleryPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <PetGallery />;
}
