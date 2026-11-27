import React, { useEffect, useRef, useState } from 'react';
import { apiGet, apiPost, getWebSocketUrl } from './api';
import { RingBuffer, ArrayStack, FifoQueue } from './utils/dsaCore';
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
import DiffAmpMirrorPage from './pages/DiffAmpMirrorPage';
import LogicGatesPage from './pages/LogicGatesPage';
import SwitchingFamiliesPage from './pages/SwitchingFamiliesPage';
import MeasurementsGalleryPage from './pages/MeasurementsGalleryPage';
import SyllabusMapPage from './pages/SyllabusMapPage';
import ArraysComplexityPage from './pages/ArraysComplexityPage';
import LinkedListPage from './pages/LinkedListPage';
import StacksPage from './pages/StacksPage';
import QueuesHeapsPage from './pages/QueuesHeapsPage';
import HashTablesPage from './pages/HashTablesPage';
import TreesPage from './pages/TreesPage';
import GraphsPathPage from './pages/GraphsPathPage';
import SortingSearchingPage from './pages/SortingSearchingPage';
import RecursionDpPage from './pages/RecursionDpPage';
import DsaSyllabusPage from './pages/DsaSyllabusPage';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [robotState, setRobotState] = useState(null);
  const [gestureFrame, setGestureFrame] = useState(null);
  const [telemetryHistory, setTelemetryHistory] = useState([]);
  const [undoView, setUndoView] = useState([]);
  const [redoView, setRedoView] = useState([]);
  const [cmdQueueView, setCmdQueueView] = useState([]);
  const wsRef = useRef(null);
  const ringRef = useRef(new RingBuffer(24));
  const undoRef = useRef(new ArrayStack());
  const redoRef = useRef(new ArrayStack());
  const cmdQueueRef = useRef(new FifoQueue());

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
          if (msg.data) {
            setRobotState(msg.data);
            if (msg.data.joints) {
              ringRef.current.push({ t: new Date().toLocaleTimeString(), ...msg.data.joints });
              setTelemetryHistory(ringRef.current.toArray());
            }
          }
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

  const recordCmdLog = (cmdStr) => {
    cmdQueueRef.current.enqueue({ t: new Date().toLocaleTimeString(), cmd: cmdStr });
    if (cmdQueueRef.current.items.length > 12) cmdQueueRef.current.dequeue();
    setCmdQueueView(cmdQueueRef.current.toArray());
  };

  const handleChangeJoint = (key, value, mode = 'Manual') => {
    if (robotState?.joints) {
      undoRef.current.push({ ...robotState.joints });
      redoRef.current = new ArrayStack();
      setUndoView(undoRef.current.toArray());
      setRedoView([]);
    }
    setRobotState((prev) =>
      prev
        ? {
            ...prev,
            joints: { ...prev.joints, [key]: value },
            control_mode: mode,
          }
        : prev
    );
    apiPost('/api/joints', { [key]: value, mode })
      .then((s) => {
        setRobotState(s);
        recordCmdLog(s.last_cmd);
      })
      .catch(console.error);
  };

  const handleUndo = () => {
    const prevJoints = undoRef.current.pop();
    if (!prevJoints || !robotState?.joints) return;
    redoRef.current.push({ ...robotState.joints });
    setUndoView(undoRef.current.toArray());
    setRedoView(redoRef.current.toArray());
    apiPost('/api/joints', { ...prevJoints, mode: 'Undo' }).then(setRobotState).catch(console.error);
  };

  const handleRedo = () => {
    const nextJoints = redoRef.current.pop();
    if (!nextJoints || !robotState?.joints) return;
    undoRef.current.push({ ...robotState.joints });
    setUndoView(undoRef.current.toArray());
    setRedoView(redoRef.current.toArray());
    apiPost('/api/joints', { ...nextJoints, mode: 'Redo' }).then(setRobotState).catch(console.error);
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
              onUndo={handleUndo}
              onRedo={handleRedo}
              canUndo={undoView.length > 0}
              canRedo={redoView.length > 0}
            />
          )}
          {activePage === 'pid' && <PidTuningPage state={robotState} />}
          {activePage === 'gesture' && <GesturePage state={robotState} gestureFrame={gestureFrame} />}
          {activePage === 'voice' && <VoicePage />}
          {activePage === 'motion' && (
            <MotionRecorderPage
              state={robotState}
              onChangeJoint={handleChangeJoint}
              onHome={() => handlePreset('home')}
            />
          )}
          {activePage === 'kinematics' && (
            <KinematicsPage state={robotState} onChangeJoint={handleChangeJoint} />
          )}
          {activePage === 'connections' && <ConnectionsPage state={robotState} />}
          {activePage === 'pwm_lab' && (
            <PwmElectronicsPage state={robotState} onChangeJoint={handleChangeJoint} />
          )}
          {activePage === 'rc_lab' && <RcFilterLabPage />}
          {activePage === 'clipper_lab' && <ClipperClamperPage />}
          {activePage === 'timer_555' && (
            <Timer555Page state={robotState} onChangeJoint={handleChangeJoint} />
          )}
          {activePage === 'diff_amp' && <DiffAmpMirrorPage />}
          {activePage === 'logic_lab' && <LogicGatesPage state={robotState} />}
          {activePage === 'switching_lab' && <SwitchingFamiliesPage />}
          {activePage === 'measurements' && <MeasurementsGalleryPage />}
          {activePage === 'syllabus_map' && <SyllabusMapPage onNavigate={setActivePage} />}
          {activePage === 'dsa_arrays' && (
            <ArraysComplexityPage state={robotState} telemetryHistory={telemetryHistory} />
          )}
          {activePage === 'dsa_linked' && (
            <LinkedListPage state={robotState} onChangeJoint={handleChangeJoint} />
          )}
          {activePage === 'dsa_stacks' && (
            <StacksPage
              undoStack={undoView}
              redoStack={redoView}
              onUndo={handleUndo}
              onRedo={handleRedo}
            />
          )}
          {activePage === 'dsa_queues' && <QueuesHeapsPage cmdQueue={cmdQueueView} />}
          {activePage === 'dsa_hash' && <HashTablesPage />}
          {activePage === 'dsa_trees' && <TreesPage state={robotState} />}
          {activePage === 'dsa_graphs' && <GraphsPathPage onChangeJoint={handleChangeJoint} />}
          {activePage === 'dsa_sort' && <SortingSearchingPage />}
          {activePage === 'dsa_dp' && <RecursionDpPage />}
          {activePage === 'dsa_syllabus' && <DsaSyllabusPage onNavigate={setActivePage} />}
        </main>
      </div>
    </div>
  );
}
