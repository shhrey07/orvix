import { notFound } from "next/navigation";
import { data } from "@/lib/tmdb";
import { TitleDetail } from "@/components/TitleDetail";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await data.detail("movie", id);
  return { title: d?.title || "Movie", description: d?.overview?.slice(0, 160) };
}

export default async function MoviePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const detail = await data.detail("movie", id);
  if (!detail) notFound();
  return <TitleDetail detail={detail} type="movie" />;
}
