import React, { useState } from 'react';
import { QuizSessionProvider, useQuizSession } from './contexts/QuizSessionContext';
import { PimpinhaSplash } from './components/common/PimpinhaSplash';
import { HomeScreen } from './components/home/HomeScreen';
import { Step1FormatChoice } from './components/wizard/Step1FormatChoice';
import { ManualBuilder } from './components/wizard/ManualBuilder';
import { TemplateSelector } from './components/wizard/TemplateSelector';
import { Step2HostLobby } from './components/wizard/Step2HostLobby';
import { HostGameControl } from './components/wizard/HostGameControl';
import { PlayerLobby, PlayerGameView } from './components/player/PlayerViews';
import { TvWaitingView, TvDashboardView } from './components/tv/TvViews';
import { TestPageContainer } from './components/test/TestPages';

const ScreenRouter: React.FC = () => {
  const { screen, error, clearError } = useQuizSession();

  const renderScreen = () => {
    switch (screen) {
      case 'HOME':
        return <HomeScreen />;
      case 'WIZARD_STEP1':
        return <Step1FormatChoice />;
      case 'WIZARD_MANUAL':
        return <ManualBuilder />;
      case 'WIZARD_TEMPLATES':
        return <TemplateSelector />;
      case 'HOST_LOBBY':
        return <Step2HostLobby />;
      case 'HOST_GAME':
        return <HostGameControl />;
      case 'PLAYER_LOBBY':
        return <PlayerLobby />;
      case 'PLAYER_GAME':
        return <PlayerGameView />;
      case 'TV_WAITING':
        return <TvWaitingView />;
      case 'TV_DASHBOARD':
        return <TvDashboardView />;
      case 'TEST_PAGE':
        return <TestPageContainer />;
    }
  };

  return (
    <div className="app-shell">
      {error && (
        <div className="error-toast" onClick={clearError}>
          ⚠️ {error} (clique para fechar)
        </div>
      )}
      {renderScreen()}
    </div>
  );
};

export const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <QuizSessionProvider>
      {showSplash && <PimpinhaSplash onFinish={() => setShowSplash(false)} />}
      <ScreenRouter />
    </QuizSessionProvider>
  );
};

export default App;
