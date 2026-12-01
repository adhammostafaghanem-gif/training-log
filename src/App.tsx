import React from 'react';
import { AthleteProvider, useAthlete } from './context/AthleteContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardView } from './components/dashboard/DashboardView';
import { DailyTrackingView } from './components/daily/DailyTrackingView';
import { TrainingLogView } from './components/training/TrainingLogView';
import { SportsActivitiesView } from './components/sports/SportsActivitiesView';
import { StreaksConsistencyView } from './components/streaks/StreaksConsistencyView';
import { StepsTrackerView } from './components/steps/StepsTrackerView';
import { NutritionTrackerView } from './components/nutrition/NutritionTrackerView';
import { PerformanceAnalyticsView } from './components/analytics/PerformanceAnalyticsView';
import { RecoveryHabitsView } from './components/recovery/RecoveryHabitsView';
import { SettingsView } from './components/settings/SettingsView';

const ActiveSectionRouter: React.FC = () => {
  const { activeSection } = useAthlete();

  switch (activeSection) {
    case 'dashboard':
      return <DashboardView />;
    case 'daily':
      return <DailyTrackingView />;
    case 'training':
      return <TrainingLogView />;
    case 'sports':
      return <SportsActivitiesView />;
    case 'streaks':
      return <StreaksConsistencyView />;
    case 'steps':
      return <StepsTrackerView />;
    case 'nutrition':
      return <NutritionTrackerView />;
    case 'analytics':
      return <PerformanceAnalyticsView />;
    case 'recovery':
      return <RecoveryHabitsView />;
    case 'settings':
      return <SettingsView />;
    default:
      return <DashboardView />;
  }
};

export default function App() {
  return (
    <AthleteProvider>
      <AppShell>
        <ActiveSectionRouter />
      </AppShell>
    </AthleteProvider>
  );
}
