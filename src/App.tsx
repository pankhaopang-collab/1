/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { WorkstationProvider, useWorkstation } from './context/WorkstationContext';
import { Sidebar } from './components/Layout/Sidebar';
import { TopBar } from './components/Layout/TopBar';
import { DashboardView } from './components/Views/DashboardView';
import { PortfolioView } from './components/Views/PortfolioView';
import { RebalanceHubView } from './components/Views/RebalanceHubView';
import { StressTestView } from './components/Views/StressTestView';
import { MarketsView } from './components/Views/MarketsView';
import { SettingsView } from './components/Views/SettingsView';
import { ToastContainer } from './components/UI/ToastContainer';
import { AuditModal } from './components/Modals/AuditModal';
import { CommandPalette } from './components/UI/CommandPalette';
import { GeminiDeskChat } from './components/Chat/GeminiDeskChat';
import { VoiceTranscriberModal } from './components/Modals/VoiceTranscriberModal';

const WorkstationShell: React.FC = () => {
  const { activeRoute } = useWorkstation();

  return (
    <div className="min-h-screen bg-background text-on-surface">
      <Sidebar />
      <div className="lg:pl-64">
        <TopBar />
        <main className="relative pt-16 bg-surface min-h-screen">
          {activeRoute === 'overview-dashboard' && <DashboardView />}
          {activeRoute === 'portfolio-holdings' && <PortfolioView />}
          {activeRoute === 'rebalance-hub' && <RebalanceHubView />}
          {activeRoute === 'stress-test-quant' && <StressTestView />}
          {activeRoute === 'markets-charts' && <MarketsView />}
          {activeRoute === 'api-settings' && <SettingsView />}
        </main>
      </div>
      <ToastContainer />
      <AuditModal />
      <CommandPalette />
      <VoiceTranscriberModal />
      <GeminiDeskChat />
    </div>
  );
};

export default function App() {
  return (
    <WorkstationProvider>
      <WorkstationShell />
    </WorkstationProvider>
  );
}
