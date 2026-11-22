import { notFound } from "next/navigation";
import { GameScreen } from "@/components/games/GameScreen";
import { GAME_IDS } from "@/lib/games";
import type { GameId } from "@/lib/types";

export const dynamicParams = false;

export function generateStaticParams() {
  return GAME_IDS.map((game) => ({ game }));
}

export default async function PlayPage({ params }: PageProps<"/play/[game]">) {
  const { game } = await params;
  if (!GAME_IDS.includes(game as GameId)) notFound();
  return <GameScreen game={game as GameId} />;
}
