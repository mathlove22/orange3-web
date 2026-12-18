import { create } from 'zustand';
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Connection,
  Edge,
  EdgeChange,
  Node,
  NodeChange,
} from '@xyflow/react';
import {
  AddonId,
  ChannelLink,
  FloatingWindowState,
  LanguageMode,
  NodeRuntimeOutput,
  OrangeEdgeData,
  OrangeNodeData,
} from '../types/orange';
import { getDefaultChannelLinks, WIDGET_REGISTRY } from '../engine/registry';
import { executeWorkflowGraph } from '../engine/executor';
import { EXAMPLE_WORKFLOWS } from '../engine/examples';

interface QuickMenuState {
  open: boolean;
  screenX: number;
  screenY: number;
  flowX: number;
  flowY: number;
  sourceNodeId?: string;
}

interface OrangeStoreState {
  nodes: Node<OrangeNodeData>[];
  edges: Edge<OrangeEdgeData>[];
  runtime: Record<string, NodeRuntimeOutput>;
  openWindows: FloatingWindowState[];
  topZIndex: number;
  displayWidgetsOnTop: boolean;
  enabledAddons: Record<AddonId, boolean>;
  language: LanguageMode;

  selectedNodeId: string | null;
  renamingNodeId: string | null;
  editLinksEdgeId: string | null;
  quickMenu: QuickMenuState;
  addonsModalOpen: boolean;
  examplesModalOpen: boolean;
  aboutModalOpen: boolean;
  isExecuting: boolean;

  // Actions
  onNodesChange: (changes: NodeChange<Node<OrangeNodeData>>[]) => void;
  onEdgesChange: (changes: EdgeChange<Edge<OrangeEdgeData>>[]) => void;
  onConnect: (connection: Connection) => void;

  addWidgetNode: (widgetType: string, x: number, y: number, connectFromNodeId?: string) => string;
  updateNodeSettings: (nodeId: string, partialSettings: Record<string, any>) => void;
  renameNode: (nodeId: string, newLabel: string) => void;
  duplicateSelectedNode: () => void;
  deleteSelected: () => void;
  setSelectedNodeId: (id: string | null) => void;
  setRenamingNodeId: (id: string | null) => void;

  // Edge / Link editing
  openEditLinks: (edgeId: string | null) => void;
  updateEdgeLinks: (edgeId: string, links: ChannelLink[]) => void;

  // Floating windows (MDI)
  openWidgetWindow: (nodeId: string) => void;
  closeWidgetWindow: (nodeId: string) => void;
  focusWidgetWindow: (nodeId: string) => void;
  moveResizeWindow: (nodeId: string, rect: Partial<Pick<FloatingWindowState, 'x' | 'y' | 'width' | 'height' | 'minimized'>>) => void;
  closeAllWindows: () => void;
  cascadeWindows: () => void;
  toggleDisplayOnTop: () => void;

  // Menus & Modals
  setLanguage: (lang: LanguageMode) => void;
  toggleAddon: (addon: AddonId) => void;
  setAddonsModalOpen: (open: boolean) => void;
  setExamplesModalOpen: (open: boolean) => void;
  setAboutModalOpen: (open: boolean) => void;
  openQuickMenu: (state: Omit<QuickMenuState, 'open'>) => void;
  closeQuickMenu: () => void;

  // Workflow lifecycle
  runGraph: () => Promise<void>;
  newWorkflow: () => void;
  loadWorkflow: (nodes: Node<OrangeNodeData>[], edges: Edge<OrangeEdgeData>[]) => void;
  loadExample: (exampleId: string) => void;
  getInputsForNode: (nodeId: string) => Record<string, any[]>;
}

let execCounter = 0;

function makeUniqueLabel(base: string, nodes: Node<OrangeNodeData>[]): string {
  const existing = new Set(nodes.map((n) => n.data.label));
  if (!existing.has(base)) return base;
  let i = 1;
  while (existing.has(`${base} (${i})`)) i++;
  return `${base} (${i})`;
}

const initialExample = EXAMPLE_WORKFLOWS[0];

export const useOrangeStore = create<OrangeStoreState>((set, get) => ({
  nodes: initialExample.nodes,
  edges: initialExample.edges,
  runtime: {},
  openWindows: [],
  topZIndex: 100,
  displayWidgetsOnTop: true,
  enabledAddons: {
    geo: true,
    image: true,
    text: true,
    timeseries: true,
  },
  language: 'en',

  selectedNodeId: null,
  renamingNodeId: null,
  editLinksEdgeId: null,
  quickMenu: { open: false, screenX: 0, screenY: 0, flowX: 0, flowY: 0 },
  addonsModalOpen: false,
  examplesModalOpen: false,
  aboutModalOpen: false,
  isExecuting: false,

  onNodesChange: (changes) => {
    const nextNodes = applyNodeChanges(changes, get().nodes);
    const removedIds = changes.filter((c) => c.type === 'remove').map((c) => c.id);
    set((st) => ({
      nodes: nextNodes,
      openWindows: removedIds.length
        ? st.openWindows.filter((w) => !removedIds.includes(w.nodeId))
        : st.openWindows,
    }));
    if (removedIds.length > 0) get().runGraph();
  },

  onEdgesChange: (changes) => {
    const nextEdges = applyEdgeChanges(changes, get().edges);
    const structural = changes.some((c) => c.type === 'remove' || c.type === 'add');
    set({ edges: nextEdges });
    if (structural) get().runGraph();
  },

  onConnect: (connection) => {
    const { nodes, edges } = get();
    if (!connection.source || !connection.target || connection.source === connection.target) return;
    const srcNode = nodes.find((n) => n.id === connection.source);
    const tgtNode = nodes.find((n) => n.id === connection.target);
    if (!srcNode || !tgtNode) return;

    // Check if edge already exists between source & target
    const existing = edges.find((e) => e.source === connection.source && e.target === connection.target);
    if (existing) {
      set({ editLinksEdgeId: existing.id });
      return;
    }

    const defaultLinks = getDefaultChannelLinks(srcNode.data.widgetType, tgtNode.data.widgetType);
    if (defaultLinks.length === 0) return;

    // If connecting a second input to Merge Data and 'Data' is already taken, auto-map to 'Extra Data'!
    if (tgtNode.data.widgetType === 'merge-data') {
      const hasPrimary = edges.some(
        (e) => e.target === tgtNode.id && e.data?.links?.some((l) => l.targetChannel === 'Data')
      );
      if (hasPrimary) {
        defaultLinks[0] = { sourceChannel: defaultLinks[0].sourceChannel, targetChannel: 'Extra Data' };
      }
    }

    const newEdge: Edge<OrangeEdgeData> = {
      id: `e_${connection.source}_${connection.target}_${Date.now()}`,
      type: 'orangeEdge',
      source: connection.source,
      target: connection.target,
      data: { links: defaultLinks },
    };
    set({ edges: addEdge(newEdge, edges) });
    get().runGraph();
  },

  addWidgetNode: (widgetType, x, y, connectFromNodeId) => {
    const meta = WIDGET_REGISTRY[widgetType];
    if (!meta) return '';
    const { nodes } = get();
    const id = `w_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const newNode: Node<OrangeNodeData> = {
      id,
      type: 'orangeNode',
      position: { x, y },
      data: {
        widgetType,
        label: makeUniqueLabel(meta.name, nodes),
        settings: JSON.parse(JSON.stringify(meta.defaultSettings)),
      },
    };
    set({ nodes: [...nodes, newNode], selectedNodeId: id });
    if (connectFromNodeId) {
      get().onConnect({ source: connectFromNodeId, target: id, sourceHandle: null, targetHandle: null });
    } else {
      get().runGraph();
    }
    return id;
  },

  updateNodeSettings: (nodeId, partialSettings) => {
    set((st) => ({
      nodes: st.nodes.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              data: {
                ...n.data,
                settings: { ...n.data.settings, ...partialSettings },
              },
            }
          : n
      ),
    }));
    get().runGraph();
  },

  renameNode: (nodeId, newLabel) => {
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    set((st) => ({
      nodes: st.nodes.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, label: trimmed } } : n)),
      renamingNodeId: null,
    }));
  },

  duplicateSelectedNode: () => {
    const { selectedNodeId, nodes } = get();
    const orig = nodes.find((n) => n.id === selectedNodeId);
    if (!orig) return;
    const id = `w_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const copy: Node<OrangeNodeData> = {
      id,
      type: 'orangeNode',
      position: { x: orig.position.x + 40, y: orig.position.y + 40 },
      data: {
        widgetType: orig.data.widgetType,
        label: makeUniqueLabel(orig.data.label, nodes),
        settings: JSON.parse(JSON.stringify(orig.data.settings)),
      },
    };
    set({ nodes: [...nodes, copy], selectedNodeId: id });
    get().runGraph();
  },

  deleteSelected: () => {
    const { nodes, edges, openWindows, selectedNodeId } = get();
    const selNodeIds = new Set(nodes.filter((n) => n.selected || n.id === selectedNodeId).map((n) => n.id));
    const selEdgeIds = new Set(edges.filter((e) => e.selected).map((e) => e.id));
    if (selNodeIds.size === 0 && selEdgeIds.size === 0) return;

    const nextNodes = nodes.filter((n) => !selNodeIds.has(n.id));
    const nextEdges = edges.filter(
      (e) => !selEdgeIds.has(e.id) && !selNodeIds.has(e.source) && !selNodeIds.has(e.target)
    );
    const nextWin = openWindows.filter((w) => !selNodeIds.has(w.nodeId));
    set({ nodes: nextNodes, edges: nextEdges, openWindows: nextWin, selectedNodeId: null });
    get().runGraph();
  },

  setSelectedNodeId: (id) => set({ selectedNodeId: id }),
  setRenamingNodeId: (id) => set({ renamingNodeId: id }),

  openEditLinks: (edgeId) => set({ editLinksEdgeId: edgeId }),

  updateEdgeLinks: (edgeId, links) => {
    const { edges } = get();
    if (links.length === 0) {
      set({ edges: edges.filter((e) => e.id !== edgeId), editLinksEdgeId: null });
    } else {
      set({
        edges: edges.map((e) => (e.id === edgeId ? { ...e, data: { ...e.data, links } } : e)),
        editLinksEdgeId: null,
      });
    }
    get().runGraph();
  },

  openWidgetWindow: (nodeId) => {
    const { openWindows, topZIndex, nodes } = get();
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) return;
    const existing = openWindows.find((w) => w.nodeId === nodeId);
    const nextZ = topZIndex + 1;
    if (existing) {
      set({
        topZIndex: nextZ,
        openWindows: openWindows.map((w) => (w.nodeId === nodeId ? { ...w, zIndex: nextZ, minimized: false } : w)),
      });
      return;
    }
    const meta = WIDGET_REGISTRY[node.data.widgetType];
    const width = Math.min(meta?.defaultSize?.width || 620, window.innerWidth - 60);
    const height = Math.min(meta?.defaultSize?.height || 460, window.innerHeight - 90);
    const offset = (openWindows.length % 6) * 28;
    const x = Math.max(240, Math.min(window.innerWidth - width - 20, 270 + offset));
    const y = Math.max(50, Math.min(window.innerHeight - height - 20, 64 + offset));
    set({
      topZIndex: nextZ,
      openWindows: [...openWindows, { nodeId, x, y, width, height, zIndex: nextZ, minimized: false }],
    });
  },

  closeWidgetWindow: (nodeId) =>
    set((st) => ({ openWindows: st.openWindows.filter((w) => w.nodeId !== nodeId) })),

  focusWidgetWindow: (nodeId) =>
    set((st) => {
      const nextZ = st.topZIndex + 1;
      return {
        topZIndex: nextZ,
        openWindows: st.openWindows.map((w) => (w.nodeId === nodeId ? { ...w, zIndex: nextZ } : w)),
      };
    }),

  moveResizeWindow: (nodeId, rect) =>
    set((st) => ({
      openWindows: st.openWindows.map((w) => (w.nodeId === nodeId ? { ...w, ...rect } : w)),
    })),

  closeAllWindows: () => set({ openWindows: [] }),

  cascadeWindows: () =>
    set((st) => ({
      openWindows: st.openWindows.map((w, i) => ({
        ...w,
        x: 260 + i * 32,
        y: 62 + i * 32,
        minimized: false,
      })),
    })),

  toggleDisplayOnTop: () => set((st) => ({ displayWidgetsOnTop: !st.displayWidgetsOnTop })),

  setLanguage: (lang) => set({ language: lang }),

  toggleAddon: (addon) =>
    set((st) => ({
      enabledAddons: { ...st.enabledAddons, [addon]: !st.enabledAddons[addon] },
    })),

  setAddonsModalOpen: (open) => set({ addonsModalOpen: open }),
  setExamplesModalOpen: (open) => set({ examplesModalOpen: open }),
  setAboutModalOpen: (open) => set({ aboutModalOpen: open }),

  openQuickMenu: (q) => set({ quickMenu: { ...q, open: true } }),
  closeQuickMenu: () => set((st) => ({ quickMenu: { ...st.quickMenu, open: false } })),

  runGraph: async () => {
    const runId = ++execCounter;
    set({ isExecuting: true });
    const { nodes, edges } = get();
    const res = await executeWorkflowGraph(nodes, edges);
    if (runId === execCounter) {
      set({ runtime: res, isExecuting: false });
    }
  },

  newWorkflow: () => {
    set({ nodes: [], edges: [], runtime: {}, openWindows: [], selectedNodeId: null });
  },

  loadWorkflow: (nodes, edges) => {
    set({ nodes, edges, runtime: {}, openWindows: [], selectedNodeId: null });
    get().runGraph();
  },

  loadExample: (exampleId) => {
    const ex = EXAMPLE_WORKFLOWS.find((e) => e.id === exampleId);
    if (!ex) return;
    // Deep clone nodes & edges so edits don't mutate template
    const clonedNodes: Node<OrangeNodeData>[] = JSON.parse(JSON.stringify(ex.nodes));
    const clonedEdges: Edge<OrangeEdgeData>[] = JSON.parse(JSON.stringify(ex.edges));
    set({
      nodes: clonedNodes,
      edges: clonedEdges,
      runtime: {},
      openWindows: [],
      selectedNodeId: null,
      examplesModalOpen: false,
    });
    get().runGraph();
  },

  getInputsForNode: (nodeId) => {
    const { edges, runtime } = get();
    const map: Record<string, any[]> = {};
    for (const e of edges) {
      if (e.target !== nodeId) continue;
      const srcOut = runtime[e.source]?.outputs;
      if (!srcOut) continue;
      for (const lnk of e.data?.links || []) {
        const val = srcOut[lnk.sourceChannel];
        if (val !== undefined && val !== null) {
          if (!map[lnk.targetChannel]) map[lnk.targetChannel] = [];
          map[lnk.targetChannel].push(val);
        }
      }
    }
    return map;
  },
}));
