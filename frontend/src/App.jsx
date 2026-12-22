import { AppProvider, useApp } from './context/AppContext.jsx';
import { OnboardingScreen } from './screens/OnboardingScreen.jsx';
import { HomeScreen } from './screens/HomeScreen.jsx';
import { PlannerScreen } from './screens/PlannerScreen.jsx';
import { ExploreScreen } from './screens/ExploreScreen.jsx';
import { WalletScreen } from './screens/WalletScreen.jsx';
import { ProfileScreen } from './screens/ProfileScreen.jsx';
import { TrackingScreen } from './screens/TrackingScreen.jsx';
import { RescueScreen } from './screens/RescueScreen.jsx';
import { ToastStack } from './components/Toast.jsx';
import { DemoControls } from './components/DemoControls.jsx';
import { TopNav } from './components/TopNav.jsx';
import { FloatingBottomNav } from './components/FloatingBottomNav.jsx';

function AppContent() {
  const { state } = useApp();

  if (!state.onboarded) {
    return (
      <div className="min-h-screen bg-[#FFF4EC] flex items-start justify-center">
        <div className="w-full max-w-lg">
          <OnboardingScreen />
        </div>
      </div>
    );
  }

  const screen = state.currentScreen;

  const renderScreen = () => {
    switch (screen) {
      case 'home':     return <HomeScreen />;
      case 'planner':  return <PlannerScreen />;
      case 'explore':  return <ExploreScreen />;
      case 'wallet':   return <WalletScreen />;
      case 'profile':  return <ProfileScreen />;
      case 'tracking': return <TrackingScreen />;
      case 'rescue':   return <RescueScreen />;
      default:         return <HomeScreen />;
    }
  };

  /* Planner needs full-height; all others scroll freely */
  const isFullHeight = screen === 'planner';

  /* On the Home screen the viewport should appear fully orange until the user
     scrolls past the hero. We achieve this by giving the root element an orange
     background that is exactly as tall as the viewport – the white page content
     below it paints over it naturally as the user scrolls. Every other screen
     gets a plain white background. */
  const isHome = screen === 'home';

  return (
    <div
      className="min-h-screen"
      style={{
        fontFamily: "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif",
        /* Orange fills the first viewport-height; white takes over below */
        background: isHome
          ? 'linear-gradient(to bottom, #FF5200 100vh, #FFFFFF 100vh)'
          : '#FFFFFF',
      }}
    >
      {/* Sticky top navigation */}
      <TopNav />

      {/* Main content */}
      <main
        className={isFullHeight ? 'h-[calc(100vh-64px)]' : ''}
        style={{ paddingBottom: isFullHeight ? 0 : '96px' }}
      >
        <div className={`mx-auto max-w-[1200px] ${isFullHeight ? 'h-full' : ''}`}>
          {renderScreen()}
        </div>
      </main>

      {/* Mobile floating bottom tab bar */}
      <FloatingBottomNav />

      <DemoControls />
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
