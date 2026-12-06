import { GameSelector } from "./components/GameSelector.tsx";
import { GameView } from "./components/GameView.tsx";
import { UpdatePrompt } from "./components/UpdatePrompt.tsx";
import { useHashRoute } from "./hooks/useHashRoute.ts";

export default function App() {
  const [route, navigate] = useHashRoute();

  return (
    <>
      {route.name === "home" ? (
        <GameSelector onOpen={(key) => navigate({ name: "game", key, tab: "guide" })} />
      ) : (
        <GameView route={route} navigate={navigate} />
      )}
      <UpdatePrompt />
    </>
  );
}
