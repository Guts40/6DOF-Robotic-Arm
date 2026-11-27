import React from 'react';
import JointTelemetryStrip from '../components/JointTelemetryStrip';
import ArmViewport3D from '../components/ArmViewport3D';
import JointRadar from '../components/JointRadar';
import JointControlPanel from '../components/JointControlPanel';

export default function DashboardPage({ state, onChangeJoint, onHome }) {
  return (
    <div className="space-y-3">
      <JointTelemetryStrip joints={state?.joints} />

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-3 items-stretch">
        <ArmViewport3D
          joints={state?.joints}
          kinematics={state?.kinematics}
          latencyMs={state?.latency_ms}
        />

        <div className="flex flex-col gap-3">
          <JointRadar
            joints={state?.joints}
            kinematics={state?.kinematics}
            controlMode={state?.control_mode}
          />
          <JointControlPanel
            joints={state?.joints}
            onChangeJoint={onChangeJoint}
            onHome={onHome}
            lastCmd={state?.last_cmd}
            espConnected={state?.esp32_connected}
          />
        </div>
      </div>
    </div>
  );
}
