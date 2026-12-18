import React, { useEffect, useRef } from 'react';
import { Edge, Node, ReactFlowInstance, ReactFlowProvider } from '@xyflow/react';
import { OrangeEdgeData, OrangeNodeData } from './types/orange';
import { useOrangeStore } from './store/useOrangeStore';
import { MenuBar } from './components/MenuBar';
import { Toolbox } from './components/Toolbox';
import { OrangeCanvas } from './components/Canvas/OrangeCanvas';
import { EditLinksModal } from './components/Canvas/EditLinksModal';
import { QuickMenu } from './components/Canvas/QuickMenu';
import { WindowManager } from './components/WindowManager';
import { AboutModal, AddonsModal, ExamplesModal } from './components/Modals';

export default function App() {
  const runGraph = useOrangeStore((s) => s.runGraph);
  const flowRef = useRef<ReactFlowInstance<Node<OrangeNodeData>, Edge<OrangeEdgeData>> | null>(null);

  useEffect(() => {
    // Run initial Iris example workflow on boot
    runGraph();
  }, [runGraph]);

  return (
    <ReactFlowProvider>
      <div className="w-screen h-screen flex flex-col overflow-hidden bg-[#F5F5F5]">
        <MenuBar
          onFitView={() => flowRef.current?.fitView({ padding: 0.25, maxZoom: 1 })}
          onZoomIn={() => flowRef.current?.zoomIn()}
          onZoomOut={() => flowRef.current?.zoomOut()}
          onResetZoom={() => flowRef.current?.setViewport({ x: 0, y: 0, zoom: 1 })}
        />

        <div className="flex-1 min-h-0 flex overflow-hidden relative">
          <Toolbox />
          <OrangeCanvas onInitFlow={(inst) => (flowRef.current = inst)} />
        </div>

        {/* Floating MDI Widget Windows */}
        <WindowManager />

        {/* Orange3 Dialogs & Popups */}
        <EditLinksModal />
        <QuickMenu />
        <AddonsModal />
        <ExamplesModal />
        <AboutModal />
      </div>
    </ReactFlowProvider>
  );
}
