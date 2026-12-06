import { GameSelector } from "@/features/catalog/GameSelector.tsx";
import { useLocale } from "@/i18n/LocaleProvider.tsx";
import { ErrorBoundary } from "./ErrorBoundary.tsx";
import { GameView } from "./GameView.tsx";
import { UpdatePrompt } from "./UpdatePrompt.tsx";
import { useHashRoute } from "./useHashRoute.ts";

export default function App() {
  const { t } = useLocale();
  const [route, navigate] = useHashRoute();

  return (
    <>
      <ErrorBoundary
        title={t.crashTitle}
        message={t.crashMessage}
        actionLabel={t.backToList}
        onReset={() => navigate({ name: "home" })}
      >
        {route.name === "home" ? (
          <GameSelector onOpen={(key) => navigate({ name: "game", key, tab: "guide" })} />
        ) : (
          <GameView route={route} navigate={navigate} />
        )}
      </ErrorBoundary>
      <UpdatePrompt />
    </>
  );
}
