import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  Footprints,
  HeartPulse,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  Shield,
  Utensils,
  X,
} from 'lucide-react';
import { useAthlete } from '../../context/AthleteContext';
import { NavSection } from '../../types/athlete';
import { formatReadableDate, getTodayStr } from '../../utils/date';

interface NavItem {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'daily', label: 'Daily Tracking', shortLabel: 'Daily', icon: CalendarCheck },
  { id: 'training', label: 'Training Log', shortLabel: 'Train', icon: Dumbbell },
  { id: 'sports', label: 'Sports & Activities', shortLabel: 'Sports', icon: Activity },
  { id: 'streaks', label: 'Streaks & Consistency', shortLabel: 'Streaks', icon: Flame },
  { id: 'steps', label: 'Steps Tracker', shortLabel: 'Steps', icon: Footprints },
  { id: 'nutrition', label: 'Nutrition Tracker', shortLabel: 'Nutrition', icon: Utensils },
  { id: 'analytics', label: 'Performance Analytics', shortLabel: 'Analytics', icon: BarChart3 },
  { id: 'recovery', label: 'Recovery & Habits', shortLabel: 'Recovery', icon: HeartPulse },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const MOBILE_PRIMARY_TABS: NavSection[] = ['dashboard', 'daily', 'training', 'streaks'];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    data,
    activeSection,
    setActiveSection,
    corruptedWarning,
    dismissCorruptedWarning,
    requestOpenSessionModal,
  } = useAthlete();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const todayStr = getTodayStr();
  const todayRec = data.dailyRecords[todayStr];

  const getRecoveryBadge = (): { label: string; colorClass: string } => {
    if (!todayRec) {
      return { label: 'Check-in Pending', colorClass: 'text-[#858D80]' };
    }
    if ((todayRec.shoulderPain ?? 0) >= 5) {
      return {
        label: `Pain Alert (${todayRec.shoulderPain}/10)`,
        colorClass: 'text-[#B96D63]',
      };
    }
    if (todayRec.isRestDay || todayRec.recoveryStatus === 'rest') {
      return { label: 'Scheduled Rest', colorClass: 'text-[#C2B28A]' };
    }
    switch (todayRec.recoveryStatus) {
      case 'optimal':
        return { label: 'Recovery Optimal', colorClass: 'text-[#8CA477]' };
      case 'fatigued':
        return { label: 'Fatigued — Pace Load', colorClass: 'text-[#C2A36B]' };
      case 'injured':
        return { label: 'Injury Caution', colorClass: 'text-[#B96D63]' };
      default:
        return { label: 'Recovery Moderate', colorClass: 'text-[#A3B18A]' };
    }
  };

  const statusInfo = getRecoveryBadge();

  const handleQuickLog = () => {
    setActiveSection('training');
    requestOpenSessionModal(true);
  };

  const handleMobileNav = (sec: NavSection) => {
    setActiveSection(sec);
    setMobileMoreOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#111512] text-[#E5E8DF] flex flex-col lg:flex-row">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 bg-[#1B211C] border-r border-[#2A332A] transition-[width] duration-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        <div className="h-16 px-4 border-b border-[#2A332A] flex items-center justify-between gap-2">
          {!sidebarCollapsed ? (
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#A3B18A] shrink-0" aria-hidden="true" />
                <span className="font-display text-lg font-bold tracking-wide text-[#E5E8DF] whitespace-nowrap truncate">
                  PROJECT ATHLETE
                </span>
              </div>
              <p className="text-[10px] text-[#858D80] tracking-wider whitespace-nowrap truncate mt-0.5">
                DISCIPLINE. PERFORMANCE. EVOLUTION.
              </p>
            </div>
          ) : (
            <div className="w-full flex justify-center">
              <Shield className="w-5 h-5 text-[#A3B18A]" aria-hidden="true" />
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full min-h-[40px] px-3 py-2 rounded-md flex items-center gap-3 text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#202920] text-[#E5E8DF] border border-[#687653]/60 font-medium'
                    : 'text-[#858D80] hover:text-[#E5E8DF] hover:bg-[#202920]/60 border border-transparent'
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#A3B18A]' : 'text-[#858D80]'}`}
                />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-[#2A332A]">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="w-full min-h-[40px] px-3 py-2 rounded-md flex items-center justify-center gap-2 text-xs text-[#858D80] hover:text-[#E5E8DF] hover:bg-[#202920] transition-colors cursor-pointer"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Top Bar */}
        <header className="hidden lg:flex h-16 px-6 bg-[#1B211C] border-b border-[#2A332A] items-center justify-between gap-8 sticky top-0 z-20">
          <div className="flex items-center gap-3 text-sm min-w-0">
            <span className="font-mono-tabular text-[#E5E8DF] font-medium whitespace-nowrap">
              {formatReadableDate(todayStr)}
            </span>
            <span className="text-[#858D80]" aria-hidden="true">
              ·
            </span>
            <span className={`font-medium whitespace-nowrap ${statusInfo.colorClass}`}>
              {statusInfo.label}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleQuickLog}
              className="min-h-[40px] px-4 py-2 rounded-md bg-[#687653] hover:bg-[#778760] text-[#E5E8DF] text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Log Session</span>
            </button>
          </div>
        </header>

        {/* Mobile Top Bar (Compact 48px) */}
        <header className="lg:hidden sticky top-0 z-20 h-12 px-4 bg-[#1B211C]/95 backdrop-blur-md border-b border-[#2A332A] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <Shield className="w-4 h-4 text-[#A3B18A] shrink-0" aria-hidden="true" />
            <span className="font-display text-base font-bold tracking-wide text-[#E5E8DF] whitespace-nowrap truncate">
              PROJECT ATHLETE
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-tabular text-xs text-[#858D80] whitespace-nowrap">
              {todayStr}
            </span>
            <button
              type="button"
              onClick={handleQuickLog}
              aria-label="Log Session"
              className="min-h-[36px] px-3 py-1.5 rounded-md bg-[#687653] text-[#E5E8DF] text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log</span>
            </button>
          </div>
        </header>

        {/* Corrupted Storage Recovery Alert */}
        {corruptedWarning && (
          <div className="mx-4 mt-4 lg:mx-6 bg-[#B96D63]/15 border border-[#B96D63]/50 rounded-lg px-4 py-3 flex items-center justify-between gap-4 text-sm">
            <span className="text-[#E5E8DF]">{corruptedWarning}</span>
            <button
              type="button"
              onClick={dismissCorruptedWarning}
              className="text-xs text-[#E5E8DF] underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 pb-20 lg:pb-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (56px) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#1B211C]/95 backdrop-blur-md border-t border-[#2A332A] grid grid-cols-5 items-center"
        aria-label="Mobile navigation"
      >
        {MOBILE_PRIMARY_TABS.map((secId) => {
          const item = NAV_ITEMS.find((i) => i.id === secId)!;
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleMobileNav(item.id)}
              className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[#A3B18A]' : 'text-[#858D80]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          className={`min-h-[44px] h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
            !MOBILE_PRIMARY_TABS.includes(activeSection) ? 'text-[#A3B18A]' : 'text-[#858D80]'
          }`}
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMoreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/70 backdrop-blur-xs flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full bg-[#1B211C] border-t border-[#2D382D] rounded-t-2xl p-4 pb-8 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#2A332A]">
              <div>
                <h2 className="font-display text-lg font-bold text-[#E5E8DF]">Command Modules</h2>
                <p className="text-xs text-[#858D80]">{formatReadableDate(todayStr)}</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md text-[#858D80] hover:text-[#E5E8DF]"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMobileNav(item.id)}
                    className={`min-h-[48px] px-3 py-2.5 rounded-lg border flex items-center gap-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#202920] border-[#687653] text-[#E5E8DF]'
                        : 'bg-[#111512] border-[#2A332A] text-[#858D80] hover:text-[#E5E8DF]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#A3B18A]' : ''}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
