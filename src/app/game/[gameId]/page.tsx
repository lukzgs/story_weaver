import GameShell from '@/components/game/game-shell';

export default function GamePage({ params }: { params: { gameId: string } }) {
  return <GameShell gameId={params.gameId} />;
}
