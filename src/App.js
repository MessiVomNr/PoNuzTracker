import DraftBotGuide from "./versus/DraftBotGuide";
import React, { useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import GenlockeSetup from "./genlocke/GenlockeSetup";
import EncounterTable from "./EncounterTable";
import TeamManager from "./TeamManager";
import SaveGameManager from "./SaveGameManager";
import GuidePage from "./pages/GuidePage";
import ImportPage from "./pages/ImportPage";
import PokemonDetail from "./pages/PokemonDetail";
import VersusHome from "./versus/VersusHome";
import VersusLobby from "./versus/VersusLobby";
import VersusGame from "./versus/VersusGame";
import DuoHome from "./duo/DuoHome";
import DuoVersusAuction from "./pages/DuoVersusAuction";
import PokemonInfo from "./pages/PokemonInfo";
import Pokedex from "./pages/Pokedex";
import GlobalEscapeMenu from "./components/GlobalEscapeMenu";
import GlobalMusic from "./components/GlobalMusic";
import GlobalPlayerProfile from "./components/GlobalPlayerProfile";
import MoveDex from "./pages/MoveDex";
import MoveDetail from "./pages/MoveDetail";
import TMStory from "./pages/TMStory";
import Controls from "./pages/Controls";
import ControlsDraft from "./pages/ControlsDraft";
import HomeMode from "./pages/HomeMode";
import OnlineMode from "./pages/OnlineMode";
import SoullinkStart from "./duo/SoullinkStart";
import DuoLobby from "./duo/DuoLobby";
import PokemonCompare from "./pages/PokemonCompare.jsx";
import TeamCompare from "./pages/TeamCompare.jsx";
import GamesHub from "./games/GamesHub";
import PartyGames from "./games/PartyGames";
import ExtraPartyGames, {EXTRA_GAMES} from "./games/ExtraPartyGames";
import ClassicTypeQuiz from "./games/ClassicTypeQuiz";
import TypeTrainerMenu from "./games/TypeTrainerMenu";
import TypeEffectivenessGame from "./games/TypeEffectivenessGame";
import PokemonTypeGuessGame from "./games/PokemonTypeGuessGame";
import NuzlockeExam from "./games/NuzlockeExam";
import { StarterThemeProvider } from "./games/GenerationFilter";
import PokemonGuessMenu from "./games/PokemonGuessMenu";
import PokemonGuessSolo from "./games/PokemonGuessSolo";
import PokemonHigherLower from "./games/PokemonHigherLower";
import OnlineGuessMenu from "./online/OnlineGuessMenu";
import OnlineGuessLobby from "./online/OnlineGuessLobby";
import OnlineGuessGame from "./online/OnlineGuessGame";

// Hook für Theme-Verwaltung
function useInitTheme() {
  useEffect(() => {
    if (!localStorage.getItem("theme")) {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const theme = prefersDark ? "dark" : "light";
      document.body.classList.add(`${theme}-mode`);
      localStorage.setItem("theme", theme);
    } else {
      const theme = localStorage.getItem("theme");
      document.body.classList.add(`${theme}-mode`);
    }
  }, []);
}

// Hook für Background-Bild nur auf Startseite
function useBackgroundControl() {
  const location = useLocation();

  useEffect(() => {
    if (["/", "/solo", "/genlocke", "/genlocke/create"].includes(location.pathname)) {
      document.body.classList.add("background-active");
    } else {
      document.body.classList.remove("background-active");
    }
  }, [location]);
}

function AppContent() {
  useInitTheme();
  useBackgroundControl();
  const location = useLocation();

  return (
    <>
      <GlobalEscapeMenu />
      <GlobalMusic />
      <GlobalPlayerProfile />
      <DraftBotGuide key={location.pathname} shortcutOnly defaultMode="side"/>
      <StarterThemeProvider key={location.pathname}>
      <Routes>
        <Route path="/" element={<HomeMode />} />

        <Route path="/games" element={<GamesHub />} />
        <Route path="/games/guess-who" element={<PartyGames key="guess" kind="guess" />} />
        <Route path="/games/memory" element={<PartyGames key="memory" kind="memory" />} />
        {Object.keys(EXTRA_GAMES).map(kind=><Route key={kind} path={"/games/"+kind} element={<ExtraPartyGames key={kind} kind={kind}/>}/>)}
        <Route path="/games/type-trainer/classic" element={<ClassicTypeQuiz />} />
        <Route path="/games/type-trainer" element={<TypeTrainerMenu />} />
        <Route path="/games/type-trainer/effectiveness" element={<TypeEffectivenessGame />} />
        <Route path="/games/type-trainer/pokemon-types" element={<PokemonTypeGuessGame />} />
        <Route path="/games/nuzlocke-exam" element={<NuzlockeExam key="exam" mode="exam" />} />
        <Route path="/games/knowledge-training" element={<NuzlockeExam key="practice" mode="practice" />} />
        <Route path="/games/pokemon-guess" element={<PokemonGuessMenu />} />
        <Route path="/games/pokemon-guess/solo" element={<PokemonGuessSolo />} />
        <Route path="/games/higher-lower" element={<PokemonHigherLower />} />
        <Route path="/games/pokemon-guess/online" element={<OnlineGuessMenu />} />
        <Route path="/games/pokemon-guess/online/:roomCode" element={<OnlineGuessLobby />} />
        <Route path="/games/pokemon-guess/online/:roomCode/game" element={<OnlineGuessGame />} />

        <Route path="/solo" element={<SaveGameManager />} />
        <Route path="/genlocke/create" element={<GenlockeSetup />} />
        <Route path="/genlocke" element={<EncounterTable />} />
        <Route path="/table" element={<EncounterTable />} />
        <Route path="/team" element={<TeamManager />} />
        <Route path="/guide" element={<GuidePage />} />
        <Route path="/import" element={<ImportPage />} />
        <Route path="/pokemon-name/:name" element={<PokemonDetail />} />
        <Route path="/versus" element={<VersusHome />} />
        <Route path="/versus/:roomId" element={<VersusLobby />} />
        <Route path="/versus/:roomId/game" element={<VersusGame />} />
        <Route path="/duo" element={<SoullinkStart />} />
        <Route path="/duo/create" element={<DuoHome />} />
        <Route path="/duo/:roomId" element={<DuoLobby />} />
        <Route path="/duo/:roomId/versus" element={<DuoVersusAuction />} />
        <Route path="/versus/:roomId/auction" element={<DuoVersusAuction />} />
        <Route path="/pokemon/:dexId" element={<PokemonInfo />} />
        <Route path="/pokedex" element={<Pokedex />} />
        <Route path="/movedex" element={<MoveDex />} />
        <Route path="/move/:moveKey" element={<MoveDetail />} />
        <Route path="/tms" element={<TMStory />} />
        <Route path="/controls" element={<Controls />} />
        <Route path="/controls/draft" element={<ControlsDraft />} />
        <Route path="/soullink" element={<SoullinkStart />} />
        <Route path="/compare/:leftId" element={<PokemonCompare />} />
        <Route path="/team-compare" element={<TeamCompare />} />
      </Routes>
      </StarterThemeProvider>
    </>
  );
}

function App() {
  return <AppContent />;
}

export default App;