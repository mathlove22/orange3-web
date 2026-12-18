import React, { useRef, useState } from 'react';
import { useOrangeStore } from '../store/useOrangeStore';
import { t } from '../i18n/translations';
import { LanguageMode } from '../types/orange';
import { parseOwsXml } from '../engine/examples';
import { BookOpen, Globe } from 'lucide-react';

interface MenuBarProps {
  onFitView: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
}

export const MenuBar: React.FC<MenuBarProps> = ({ onFitView, onZoomIn, onZoomOut, onResetZoom }) => {
  const {
    language,
    setLanguage,
    nodes,
    edges,
    newWorkflow,
    loadWorkflow,
    selectedNodeId,
    setRenamingNodeId,
    duplicateSelectedNode,
    deleteSelected,
    openWidgetWindow,
    displayWidgetsOnTop,
    toggleDisplayOnTop,
    closeAllWindows,
    cascadeWindows,
    setAddonsModalOpen,
    setExamplesModalOpen,
    setAboutModalOpen,
  } = useOrangeStore();

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = () => {
    // Strip large customTable blobs only if needed, keep clean JSON
    const payload = JSON.stringify({ version: '1.0', app: 'orange3-web', nodes, edges }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workflow.owweb.json';
    a.click();
    URL.revokeObjectURL(url);
    setOpenMenu(null);
  };

  const handleOpenFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    if (file.name.toLowerCase().endsWith('.ows') || text.trim().startsWith('<')) {
      const parsed = parseOwsXml(text);
      loadWorkflow(parsed.nodes, parsed.edges);
    } else {
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
          loadWorkflow(parsed.nodes, parsed.edges);
        }
      } catch {
        alert('Invalid workflow file.');
      }
    }
    e.target.value = '';
    setOpenMenu(null);
  };

  const menus: { id: string; label: string; items: { label: string; onClick?: () => void; divider?: boolean; checked?: boolean; shortcut?: string }[] }[] = [
    {
      id: 'file',
      label: t(language, 'menuFile'),
      items: [
        { label: t(language, 'newWorkflow'), shortcut: 'Ctrl+N', onClick: () => { newWorkflow(); setOpenMenu(null); } },
        { label: t(language, 'openWorkflow'), shortcut: 'Ctrl+O', onClick: () => { fileInputRef.current?.click(); setOpenMenu(null); } },
        { label: t(language, 'saveWorkflow'), shortcut: 'Ctrl+S', onClick: handleSave },
        { divider: true, label: '' },
        { label: t(language, 'examples'), onClick: () => { setExamplesModalOpen(true); setOpenMenu(null); } },
      ],
    },
    {
      id: 'edit',
      label: t(language, 'menuEdit'),
      items: [
        {
          label: t(language, 'renameWidget'),
          shortcut: 'F2',
          onClick: () => {
            if (selectedNodeId) setRenamingNodeId(selectedNodeId);
            setOpenMenu(null);
          },
        },
        { label: t(language, 'duplicateWidget'), shortcut: 'Ctrl+D', onClick: () => { duplicateSelectedNode(); setOpenMenu(null); } },
        { label: t(language, 'deleteSelected'), shortcut: 'Del', onClick: () => { deleteSelected(); setOpenMenu(null); } },
        { divider: true, label: '' },
        { label: t(language, 'clearCanvas'), onClick: () => { newWorkflow(); setOpenMenu(null); } },
      ],
    },
    {
      id: 'view',
      label: t(language, 'menuView'),
      items: [
        { label: t(language, 'zoomIn'), shortcut: '+', onClick: () => { onZoomIn(); setOpenMenu(null); } },
        { label: t(language, 'zoomOut'), shortcut: '-', onClick: () => { onZoomOut(); setOpenMenu(null); } },
        { label: t(language, 'resetZoom'), shortcut: '0', onClick: () => { onResetZoom(); setOpenMenu(null); } },
        { label: t(language, 'fitView'), onClick: () => { onFitView(); setOpenMenu(null); } },
      ],
    },
    {
      id: 'widget',
      label: t(language, 'menuWidget'),
      items: [
        {
          label: t(language, 'openWidget'),
          shortcut: 'Enter',
          onClick: () => {
            if (selectedNodeId) openWidgetWindow(selectedNodeId);
            setOpenMenu(null);
          },
        },
        {
          label: t(language, 'renameWidget'),
          shortcut: 'F2',
          onClick: () => {
            if (selectedNodeId) setRenamingNodeId(selectedNodeId);
            setOpenMenu(null);
          },
        },
      ],
    },
    {
      id: 'window',
      label: t(language, 'menuWindow'),
      items: [
        {
          label: t(language, 'displayOnTop'),
          checked: displayWidgetsOnTop,
          onClick: () => { toggleDisplayOnTop(); setOpenMenu(null); },
        },
        { divider: true, label: '' },
        { label: t(language, 'cascadeWindows'), onClick: () => { cascadeWindows(); setOpenMenu(null); } },
        { label: t(language, 'closeAllWindows'), onClick: () => { closeAllWindows(); setOpenMenu(null); } },
      ],
    },
    {
      id: 'options',
      label: t(language, 'menuOptions'),
      items: [
        { label: t(language, 'addons'), onClick: () => { setAddonsModalOpen(true); setOpenMenu(null); } },
        { divider: true, label: '' },
        { label: 'English (교과서 원문)', checked: language === 'en', onClick: () => { setLanguage('en'); setOpenMenu(null); } },
        { label: '한국어 (Korean)', checked: language === 'ko', onClick: () => { setLanguage('ko'); setOpenMenu(null); } },
        { label: '영문 + 한글 병기', checked: language === 'both', onClick: () => { setLanguage('both'); setOpenMenu(null); } },
      ],
    },
    {
      id: 'help',
      label: t(language, 'menuHelp'),
      items: [
        { label: t(language, 'examples'), onClick: () => { setExamplesModalOpen(true); setOpenMenu(null); } },
        { label: t(language, 'aboutOrange'), onClick: () => { setAboutModalOpen(true); setOpenMenu(null); } },
      ],
    },
  ];

  const langOptions: { id: LanguageMode; label: string }[] = [
    { id: 'en', label: 'EN' },
    { id: 'ko', label: '한국어' },
    { id: 'both', label: 'EN/한' },
  ];

  return (
    <div
      className="h-8 bg-[#F0F0F0] border-b border-[#CCCCCC] flex items-center justify-between px-2 relative z-[500]"
      onMouseLeave={() => setOpenMenu(null)}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.owweb,.ows"
        className="hidden"
        onChange={handleOpenFile}
      />

      {/* Left: Orange logo + Desktop Menu Bar */}
      <div className="flex items-center gap-0.5">
        <div className="flex items-center gap-1.5 mr-2 pr-2 border-r border-[#D0D0D0]">
          <svg width="18" height="18" viewBox="0 0 32 32">
            <circle cx="16" cy="18" r="11" fill="#F7931E" />
            <path d="M16 7c2-4 6-5 8-3-1 3-4 5-8 3z" fill="#4CAF50" />
            <circle cx="12" cy="16" r="1.5" fill="#333" />
            <circle cx="20" cy="16" r="1.5" fill="#333" />
            <path d="M12 21c2 2 6 2 8 0" stroke="#333" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </svg>
          <span className="font-bold text-[12.5px] text-[#333] tracking-tight">Orange</span>
        </div>

        {menus.map((m) => (
          <div key={m.id} className="relative">
            <button
              className={`px-2 py-1 text-[12px] rounded-sm transition-colors ${
                openMenu === m.id ? 'bg-[#D8E8F8] text-[#111]' : 'hover:bg-[#E2E2E2] text-[#222]'
              }`}
              onClick={() => setOpenMenu(openMenu === m.id ? null : m.id)}
              onMouseEnter={() => {
                if (openMenu) setOpenMenu(m.id);
              }}
            >
              {m.label}
            </button>
            {openMenu === m.id && (
              <div className="absolute left-0 top-full min-w-[230px] bg-white border border-[#BDBDBD] shadow-lg rounded-sm py-1 z-[600]">
                {m.items.map((item, idx) =>
                  item.divider ? (
                    <div key={idx} className="my-1 border-t border-[#E5E5E5]" />
                  ) : (
                    <button
                      key={idx}
                      onClick={item.onClick}
                      className="w-full text-left px-3 py-1.5 text-[12px] hover:bg-[#E6F1FC] flex items-center justify-between gap-4"
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-3 inline-block text-[#E07A18] font-bold">
                          {item.checked ? '✓' : ''}
                        </span>
                        <span>{item.label}</span>
                      </span>
                      {item.shortcut && <span className="text-[10.5px] text-[#888]">{item.shortcut}</span>}
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Right: Quick Textbook Examples + Language Switcher */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setExamplesModalOpen(true)}
          className="flex items-center gap-1 px-2.5 py-0.5 text-[11.5px] font-medium bg-[#FFF4E5] hover:bg-[#FFE4C2] text-[#B85B00] border border-[#F2BC79] rounded"
          title="교과서 실습 예제 워크플로우 불러오기"
        >
          <BookOpen size={13} />
          <span>{language === 'en' ? 'Examples / 교과서 실습' : '교과서 실습 예제'}</span>
        </button>

        <div className="flex items-center bg-[#E4E4E4] rounded p-0.5 border border-[#CCCCCC]" title="언어 전환 (English / 한국어)">
          <Globe size={12} className="mx-1 text-[#555]" />
          {langOptions.map((opt) => (
            <button
              key={opt.id}
              onClick={() => setLanguage(opt.id)}
              className={`px-1.5 py-0.5 text-[11px] rounded-sm font-medium transition-colors ${
                language === opt.id ? 'bg-white text-[#D96B00] shadow-xs' : 'text-[#555] hover:text-[#111]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
