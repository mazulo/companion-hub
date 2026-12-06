import { GameSelector } from "./components/GameSelector.tsx";
import { GameView } from "./components/GameView.tsx";
import { useHashRoute } from "./lib/router.ts";

export default function App() {
  const [route, navigate] = useHashRoute();

  if (route.name === "home") {
    return <GameSelector onOpen={(key) => navigate({ name: "game", key, tab: "guide" })} />;
  }
  return <GameView route={route} navigate={navigate} />;
}
