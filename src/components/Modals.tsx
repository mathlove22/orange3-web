import React from 'react';
import { useOrangeStore } from '../store/useOrangeStore';
import { t } from '../i18n/translations';
import { AddonId } from '../types/orange';
import { EXAMPLE_WORKFLOWS } from '../engine/examples';
import { CheckSquare, Square, Sparkles } from 'lucide-react';

const ADDON_LIST: { id: AddonId; name: string; version: string; descEn: string; descKo: string }[] = [
  {
    id: 'geo',
    name: 'Geo',
    version: '0.4.3 (Web)',
    descEn: 'Geo Map — plot latitude & longitude data on interactive maps.',
    descKo: '지도 시각화(Geo Map) — 위도·경도 기반 공간 데이터 시각화 (교과서 p.79, 196~197)',
  },
  {
    id: 'image',
    name: 'Image Analytics',
    version: '0.13.0 (Web)',
    descEn: 'Import Images, Image Viewer, and in-browser Image Embedding.',
    descKo: '이미지 분석(Import Images, Image Viewer, Image Embedding) (교과서 p.80, 194~195)',
  },
  {
    id: 'text',
    name: 'Text',
    version: '1.15.0 (Web)',
    descEn: 'Corpus, Corpus Viewer, Preprocess Text (Korean/English), Word Cloud.',
    descKo: '텍스트 마이닝(Corpus, Corpus Viewer, Preprocess Text, Word Cloud) (교과서 p.81)',
  },
  {
    id: 'timeseries',
    name: 'Timeseries',
    version: '0.8.4 (Web)',
    descEn: 'Time Slice — animate and filter datasets along timeline steps.',
    descKo: '시계열(Time Slice) — 연도/날짜 구간별 애니메이션 탐색 (교과서 p.79)',
  },
];

export const AddonsModal: React.FC = () => {
  const { addonsModalOpen, setAddonsModalOpen, enabledAddons, toggleAddon, language } = useOrangeStore();
  if (!addonsModalOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/35 z-[950] flex items-center justify-center" onClick={() => setAddonsModalOpen(false)}>
      <div
        className="bg-[#F4F4F4] border border-[#999] rounded shadow-2xl w-[540px] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-b from-white to-[#E8E8E8] border-b border-[#C6C6C6] px-3 py-1.5 flex items-center justify-between">
          <span className="font-semibold text-[12px]">{t(language, 'addonsTitle')} - Orange</span>
          <button onClick={() => setAddonsModalOpen(false)} className="text-[#666] hover:text-[#111] px-1">×</button>
        </div>

        <div className="p-4">
          <p className="text-[11.5px] text-[#555] mb-3">{t(language, 'addonsSubtitle')}</p>
          <div className="bg-white border border-[#CCCCCC] rounded overflow-hidden">
            <table className="w-full text-[11.5px] border-collapse">
              <thead>
                <tr className="bg-[#EFEFEF] border-b border-[#CCCCCC] text-left">
                  <th className="py-1.5 px-2 w-8"></th>
                  <th className="py-1.5 px-2">Name</th>
                  <th className="py-1.5 px-2 w-24">Version</th>
                  <th className="py-1.5 px-2">Description</th>
                </tr>
              </thead>
              <tbody>
                {ADDON_LIST.map((a) => {
                  const enabled = enabledAddons[a.id];
                  return (
                    <tr
                      key={a.id}
                      onClick={() => toggleAddon(a.id)}
                      className="border-b border-[#EAEAEA] hover:bg-[#F2F7FD] cursor-pointer"
                    >
                      <td className="py-2 px-2 text-center text-[#D97214]">
                        {enabled ? <CheckSquare size={15} /> : <Square size={15} className="text-[#999]" />}
                      </td>
                      <td className="py-2 px-2 font-semibold text-[#222]">{a.name}</td>
                      <td className="py-2 px-2 text-[#666]">{a.version}</td>
                      <td className="py-2 px-2 text-[#444]">{language === 'ko' ? a.descKo : a.descEn}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-4 py-2.5 bg-[#EAEAEA] border-t border-[#CCCCCC] flex justify-end gap-2">
          <button className="orange-btn orange-btn-primary" onClick={() => setAddonsModalOpen(false)}>
            {t(language, 'ok')}
          </button>
        </div>
      </div>
    </div>
  );
};

export const ExamplesModal: React.FC = () => {
  const { examplesModalOpen, setExamplesModalOpen, loadExample, language } = useOrangeStore();
  if (!examplesModalOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/35 z-[950] flex items-center justify-center" onClick={() => setExamplesModalOpen(false)}>
      <div
        className="bg-[#F4F4F4] border border-[#999] rounded shadow-2xl w-[720px] max-w-[95vw] max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-b from-white to-[#E8E8E8] border-b border-[#C6C6C6] px-3 py-2 flex items-center justify-between">
          <span className="font-semibold text-[12.5px] flex items-center gap-1.5">
            <Sparkles size={14} className="text-[#E07A18]" />
            {t(language, 'examplesTitle')}
          </span>
          <button onClick={() => setExamplesModalOpen(false)} className="text-[#666] hover:text-[#111] px-1">×</button>
        </div>

        <div className="p-4 overflow-y-auto">
          <p className="text-[11.5px] text-[#555] mb-3">{t(language, 'examplesSubtitle')}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {EXAMPLE_WORKFLOWS.map((ex) => (
              <button
                key={ex.id}
                onClick={() => loadExample(ex.id)}
                className="text-left p-3 bg-white border border-[#D4D4D4] hover:border-[#F08824] hover:bg-[#FFFBF5] rounded shadow-2xs transition-all group"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-semibold text-[12.5px] text-[#222] group-hover:text-[#C86000]">
                    {language === 'en' ? ex.title : ex.titleKo}
                  </span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#FFF0DB] text-[#A85300] font-semibold shrink-0">
                    {ex.badge}
                  </span>
                </div>
                <p className="text-[11px] text-[#666] leading-relaxed">
                  {language === 'en' ? ex.description : ex.descriptionKo}
                </p>
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 py-2 bg-[#EAEAEA] border-t border-[#CCCCCC] flex justify-end">
          <button className="orange-btn" onClick={() => setExamplesModalOpen(false)}>
            {t(language, 'close')}
          </button>
        </div>
      </div>
    </div>
  );
};

export const AboutModal: React.FC = () => {
  const { aboutModalOpen, setAboutModalOpen, language } = useOrangeStore();
  if (!aboutModalOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/35 z-[950] flex items-center justify-center" onClick={() => setAboutModalOpen(false)}>
      <div
        className="bg-white border border-[#999] rounded shadow-2xl w-[420px] p-5 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center mb-2">
          <svg width="48" height="48" viewBox="0 0 32 32">
            <circle cx="16" cy="18" r="11" fill="#F7931E" />
            <path d="M16 7c2-4 6-5 8-3-1 3-4 5-8 3z" fill="#4CAF50" />
            <circle cx="12" cy="16" r="1.5" fill="#333" />
            <circle cx="20" cy="16" r="1.5" fill="#333" />
            <path d="M12 21c2 2 6 2 8 0" stroke="#333" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          </svg>
        </div>
        <h2 className="text-[16px] font-bold text-[#222]">Orange3 Web</h2>
        <p className="text-[11.5px] text-[#666] mt-1">
          {language === 'ko'
            ? '교과서 데이터 과학 & 인공지능 실습을 브라우저에서 설치 없이 실행할 수 있는 웹 기반 Orange3 구현체입니다.'
            : 'Browser-native visual data mining & machine learning environment modeled after Orange3.'}
        </p>
        <div className="mt-3 text-[11px] text-[#555] bg-[#F7F7F7] rounded p-2.5 text-left space-y-1">
          <div>• 100% Client-side execution (no server required)</div>
          <div>• Built-in Iris, Titanic, Housing, Zoo, Text Corpora & Textbook Labs</div>
          <div>• Core + Geo, Image Analytics, Text Mining & Time Series Add-ons</div>
        </div>
        <button className="orange-btn orange-btn-primary mt-4 px-5" onClick={() => setAboutModalOpen(false)}>
          {t(language, 'ok')}
        </button>
      </div>
    </div>
  );
};
