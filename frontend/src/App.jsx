import React, { useEffect, useRef, useState } from 'react';
import { apiGet, apiPost, getWebSocketUrl } from './api';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import DashboardPage from './pages/DashboardPage';
import ManualControlPage from './pages/ManualControlPage';
import PidTuningPage from './pages/PidTuningPage';
import GesturePage from './pages/GesturePage';
import VoicePage from './pages/VoicePage';
import MotionRecorderPage from './pages/MotionRecorderPage';
import KinematicsPage from './pages/KinematicsPage';
import ConnectionsPage from './pages/ConnectionsPage';
import PwmElectronicsPage from './pages/PwmElectronicsPage';
import RcFilterLabPage from './pages/RcFilterLabPage';
import ClipperClamperPage from './pages/ClipperClamperPage';
import Timer555Page from './pages/Timer555Page';
import LogicGatesPage from './pages/LogicGatesPage';
import SwitchingFamiliesPage from './pages/SwitchingFamiliesPage';
import MeasurementsGalleryPage from './pages/MeasurementsGalleryPage';
import SyllabusMapPage from './pages/SyllabusMapPage';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [robotState, setRobotState] = useState(null);
  const [gestureFrame, setGestureFrame] = useState(null);
  const wsRef = useRef(null);

  useEffect(() => {
    apiGet('/api/state').then(setRobotState).catch(console.error);

    let ws;
    let retryTimer;
    const connectWs = () => {
      ws = new WebSocket(getWebSocketUrl());
      wsRef.current = ws;
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.data) setRobotState(msg.data);
          if (msg.gesture_frame) setGestureFrame(msg.gesture_frame);
        } catch {
          // ignore ping/pong
        }
      };
      ws.onclose = () => {
        retryTimer = setTimeout(connectWs, 2000);
      };
    };
    connectWs();

    return () => {
      clearTimeout(retryTimer);
      if (ws) ws.close();
    };
  }, []);

  const handleChangeJoint = (key, value, mode = 'Manual') => {
    setRobotState((prev) =>
      prev
        ? {
            ...prev,
            joints: { ...prev.joints, [key]: value },
            control_mode: mode,
          }
        : prev
    );
    apiPost('/api/joints', { [key]: value, mode }).then(setRobotState).catch(console.error);
  };

  const handlePreset = (name) => {
    apiPost(`/api/preset/${name}`).then(setRobotState).catch(console.error);
  };

  const handleSendCurrent = () => {
    if (!robotState?.joints) return;
    apiPost('/api/joints', { ...robotState.joints, mode: 'Manual' }).then(setRobotState).catch(console.error);
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#090B0E] text-slate-100 flex">
      <Sidebar activePage={activePage} onSelect={setActivePage} state={robotState} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <TopBar
          activePage={activePage}
          state={robotState}
          onHome={() => handlePreset('home')}
          onEstop={() => handlePreset('estop')}
        />

        <main className="flex-1 overflow-y-auto p-3.5">
          {activePage === 'dashboard' && (
            <DashboardPage
              state={robotState}
              onChangeJoint={handleChangeJoint}
              onHome={() => handlePreset('home')}
            />
          )}
          {activePage === 'manual' && (
            <ManualControlPage
              state={robotState}
              onChangeJoint={handleChangeJoint}
              onPreset={handlePreset}
              onSend={handleSendCurrent}
            />
          )}
          {activePage === 'pid' && <PidTuningPage state={robotState} />}
          {activePage === 'gesture' && <GesturePage state={robotState} gestureFrame={gestureFrame} />}
          {activePage === 'voice' && <VoicePage />}
          {activePage === 'motion' && <MotionRecorderPage state={robotState} />}
          {activePage === 'kinematics' && (
            <KinematicsPage state={robotState} onChangeJoint={handleChangeJoint} />
          )}
          {activePage === 'connections' && <ConnectionsPage state={robotState} />}
          {activePage === 'pwm_lab' && (
            <PwmElectronicsPage state={robotState} onChangeJoint={handleChangeJoint} />
          )}
          {activePage === 'rc_lab' && <RcFilterLabPage />}
          {activePage === 'clipper_lab' && <ClipperClamperPage />}
          {activePage === 'timer_555' && <Timer555Page onChangeJoint={handleChangeJoint} />}
          {activePage === 'logic_lab' && <LogicGatesPage state={robotState} />}
          {activePage === 'switching_lab' && <SwitchingFamiliesPage />}
          {activePage === 'measurements' && <MeasurementsGalleryPage />}
          {activePage === 'syllabus_map' && <SyllabusMapPage onNavigate={setActivePage} />}
        </main>
      </div>
    </div>
  );
}
