import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Controls,
  Edge,
  Node,
  OnConnectEnd,
  ReactFlow,
  ReactFlowInstance,
} from '@xyflow/react';
import { useOrangeStore } from '../../store/useOrangeStore';
import { OrangeNode } from './OrangeNode';
import { OrangeEdge } from './OrangeEdge';
import { CATEGORY_LABELS, t } from '../../i18n/translations';
import { OrangeEdgeData, OrangeNodeData } from '../../types/orange';
import { WIDGET_REGISTRY } from '../../engine/registry';
import { WidgetGlyph } from '../WidgetIcons';

const nodeTypes = { orangeNode: OrangeNode };
const edgeTypes = { orangeEdge: OrangeEdge };

interface OrangeCanvasProps {
  onInitFlow: (instance: ReactFlowInstance<Node<OrangeNodeData>, Edge<OrangeEdgeData>>) => void;
}

export const OrangeCanvas: React.FC<OrangeCanvasProps> = ({ onInitFlow }) => {
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addWidgetNode,
    setSelectedNodeId,
    selectedNodeId,
    setRenamingNodeId,
    duplicateSelectedNode,
    deleteSelected,
    openQuickMenu,
    openWidgetWindow,
    openWindows,
    focusWidgetWindow,
    moveResizeWindow,
    language,
    isExecuting,
  } = useOrangeStore();

  const flowInstanceRef = useRef<ReactFlowInstance<Node<OrangeNodeData>, Edge<OrangeEdgeData>> | null>(null);
  const connectingNodeId = useRef<string | null>(null);
  const [nodeCtxMenu, setNodeCtxMenu] = useState<{ nodeId: string; x: number; y: number } | null>(null);

  // Global keyboard shortcuts (F2 rename, Delete remove, Space quick menu)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'F2' && selectedNodeId) {
        e.preventDefault();
        setRenamingNodeId(selectedNodeId);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteSelected();
      } else if (e.key === 'Enter' && selectedNodeId) {
        openWidgetWindow(selectedNodeId);
      } else if (e.key === ' ' && flowInstanceRef.current) {
        e.preventDefault();
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const flowPos = flowInstanceRef.current.screenToFlowPosition({ x: cx, y: cy });
        openQuickMenu({ screenX: cx - 100, screenY: cy - 120, flowX: flowPos.x, flowY: flowPos.y });
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selectedNodeId, setRenamingNodeId, deleteSelected, openWidgetWindow, openQuickMenu]);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const widgetType = e.dataTransfer.getData('application/orange-widget');
      if (!widgetType || !flowInstanceRef.current) return;
      const pos = flowInstanceRef.current.screenToFlowPosition({ x: e.clientX, y: e.clientY });
      addWidgetNode(widgetType, pos.x - 45, pos.y - 30);
    },
    [addWidgetNode]
  );

  const onConnectStart = useCallback((_: any, params: { nodeId: string | null }) => {
    connectingNodeId.current = params.nodeId;
  }, []);

  const onConnectEnd: OnConnectEnd = useCallback(
    (event) => {
      if (!connectingNodeId.current || !flowInstanceRef.current) return;
      const targetEl = event.target as HTMLElement;
      const droppedOnPane = targetEl?.classList?.contains('react-flow__pane');
      if (droppedOnPane && 'clientX' in event) {
        const flowPos = flowInstanceRef.current.screenToFlowPosition({ x: event.clientX, y: event.clientY });
        openQuickMenu({
          screenX: event.clientX,
          screenY: event.clientY,
          flowX: flowPos.x - 45,
          flowY: flowPos.y - 30,
          sourceNodeId: connectingNodeId.current,
        });
      }
      connectingNodeId.current = null;
    },
    [openQuickMenu]
  );

  const minimizedWindows = openWindows.filter((w) => w.minimized);

  return (
    <div
      className="flex-1 h-full relative bg-white flex flex-col"
      onClick={() => setNodeCtxMenu(null)}
      onContextMenu={(e) => {
        e.preventDefault();
        if (!flowInstanceRef.current) return;
        const flowPos = flowInstanceRef.current.screenToFlowPosition({ x: e.clientX, y: e.clientY });
        openQuickMenu({ screenX: e.clientX, screenY: e.clientY, flowX: flowPos.x - 45, flowY: flowPos.y - 30 });
      }}
    >
      <div className="flex-1 relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onConnectStart={onConnectStart}
          onConnectEnd={onConnectEnd}
          onNodeClick={(_, n) => {
            setSelectedNodeId(n.id);
            setNodeCtxMenu(null);
          }}
          onNodeContextMenu={(e, n) => {
            e.preventDefault();
            e.stopPropagation();
            setSelectedNodeId(n.id);
            setNodeCtxMenu({ nodeId: n.id, x: e.clientX, y: e.clientY });
          }}
          onPaneClick={() => {
            setSelectedNodeId(null);
            setNodeCtxMenu(null);
          }}
          onDrop={onDrop}
          onDragOver={onDragOver}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onInit={(inst) => {
            flowInstanceRef.current = inst;
            onInitFlow(inst);
          }}
          fitView
          fitViewOptions={{ padding: 0.28, maxZoom: 1 }}
          defaultEdgeOptions={{ type: 'orangeEdge' }}
          deleteKeyCode={null}
          proOptions={{ hideAttribution: true }}
        >
          <Controls showInteractive={false} position="bottom-right" />
        </ReactFlow>

        {/* Authentic Orange3 Right-Click Node Context Menu */}
        {nodeCtxMenu && (
          <div
            className="fixed bg-white border border-[#B0B0B0] shadow-lg rounded-xs py-1 w-[170px] z-[920] text-[11.5px]"
            style={{ left: nodeCtxMenu.x, top: nodeCtxMenu.y }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="w-full text-left px-3 py-1 hover:bg-[#E6F1FC] font-medium"
              onClick={() => {
                openWidgetWindow(nodeCtxMenu.nodeId);
                setNodeCtxMenu(null);
              }}
            >
              {language === 'ko' ? '열기 (Open)' : 'Open'}
            </button>
            <button
              className="w-full text-left px-3 py-1 hover:bg-[#E6F1FC] flex justify-between"
              onClick={() => {
                setRenamingNodeId(nodeCtxMenu.nodeId);
                setNodeCtxMenu(null);
              }}
            >
              <span>{language === 'ko' ? '이름 바꾸기' : 'Rename'}</span>
              <span className="text-[10px] text-[#888]">F2</span>
            </button>
            <button
              className="w-full text-left px-3 py-1 hover:bg-[#E6F1FC]"
              onClick={() => {
                duplicateSelectedNode();
                setNodeCtxMenu(null);
              }}
            >
              {language === 'ko' ? '복제 (Duplicate)' : 'Duplicate'}
            </button>
            <div className="my-1 border-t border-[#E5E5E5]" />
            <button
              className="w-full text-left px-3 py-1 hover:bg-[#FFEAEA] text-[#C62828] flex justify-between"
              onClick={() => {
                deleteSelected();
                setNodeCtxMenu(null);
              }}
            >
              <span>{language === 'ko' ? '삭제 (Remove)' : 'Remove'}</span>
              <span className="text-[10px] text-[#C62828]">Del</span>
            </button>
          </div>
        )}

        {/* Minimized Floating Windows Dock */}
        {minimizedWindows.length > 0 && (
          <div className="absolute left-3 bottom-3 flex flex-wrap gap-1.5 z-[400]">
            {minimizedWindows.map((w) => {
              const nd = nodes.find((n) => n.id === w.nodeId);
              if (!nd) return null;
              const meta = WIDGET_REGISTRY[nd.data.widgetType];
              const cat = meta ? CATEGORY_LABELS[meta.category] : CATEGORY_LABELS.data;
              return (
                <button
                  key={w.nodeId}
                  onClick={() => {
                    moveResizeWindow(w.nodeId, { minimized: false });
                    focusWidgetWindow(w.nodeId);
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-[#F5F5F5] hover:bg-[#E5F0FC] border border-[#B8B8B8] rounded-xs shadow-sm text-[11px] font-medium"
                >
                  <span
                    className="w-4 h-4 rounded-full flex items-center justify-center border"
                    style={{ backgroundColor: cat.color, borderColor: cat.border }}
                  >
                    <WidgetGlyph type={nd.data.widgetType} size={10} />
                  </span>
                  <span>{nd.data.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Orange3 Status Bar */}
      <div className="h-6 bg-[#EFEFEF] border-t border-[#CCCCCC] px-3 flex items-center justify-between text-[10.5px] text-[#555] select-none">
        <span className="truncate">{t(language, 'canvasTip')}</span>
        <div className="flex items-center gap-3 shrink-0">
          {isExecuting && <span className="text-[#D96B00] font-semibold">Running...</span>}
          <span>
            {nodes.length} widgets · {edges.length} links
          </span>
        </div>
      </div>
    </div>
  );
};
