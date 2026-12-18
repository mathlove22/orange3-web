import React from 'react';

interface IconProps {
  type: string;
  size?: number;
  className?: string;
}

/** Crisp Orange3-inspired monochrome glyph icons rendered inside circular widget badges */
export const WidgetGlyph: React.FC<IconProps> = ({ type, size = 24, className = '' }) => {
  const s = size;
  const props = {
    width: s,
    height: s,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: '#333333',
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
  };

  switch (type) {
    case 'file':
      return (
        <svg {...props}>
          <path d="M6 3h8l4 4v14H6z" fill="#fff" fillOpacity={0.35} />
          <path d="M14 3v4h4" />
        </svg>
      );
    case 'csv-import':
      return (
        <svg {...props}>
          <path d="M6 3h8l4 4v14H6z" fill="#fff" fillOpacity={0.35} />
          <path d="M14 3v4h4" />
          <text x="12" y="16.5" textAnchor="middle" fontSize="5.8" fontWeight="700" fill="#333" stroke="none">CSV</text>
        </svg>
      );
    case 'datasets':
      return (
        <svg {...props}>
          <ellipse cx="12" cy="6" rx="6" ry="2.5" fill="#fff" fillOpacity={0.35} />
          <path d="M6 6v6c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V6" />
          <path d="M6 12v6c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-6" />
        </svg>
      );
    case 'data-table':
      return (
        <svg {...props}>
          <rect x="4" y="5" width="16" height="14" rx="1" fill="#fff" fillOpacity={0.35} />
          <path d="M4 9.5h16M4 14h16M9.5 5v14M14.5 5v14" />
        </svg>
      );
    case 'feature-statistics':
      return (
        <svg {...props}>
          <path d="M5 18V12h3v6M10.5 18V7h3v11M16 18v-8h3v8" fill="#333" fillOpacity={0.25} />
          <path d="M4 18h16" />
        </svg>
      );
    case 'data-info':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8" fill="#fff" fillOpacity={0.35} />
          <line x1="12" y1="11" x2="12" y2="16" strokeWidth={2.1} />
          <circle cx="12" cy="8" r="1" fill="#333" stroke="none" />
        </svg>
      );
    case 'paint-data':
      return (
        <svg {...props}>
          <circle cx="8" cy="9" r="1.8" fill="#333" stroke="none" />
          <circle cx="11" cy="14" r="1.8" fill="#333" stroke="none" />
          <circle cx="7" cy="15" r="1.5" fill="#333" stroke="none" />
          <path d="M14.5 13.5l5-5-2-2-5 5v2h2z" fill="#fff" fillOpacity={0.6} />
        </svg>
      );
    case 'rank':
      return (
        <svg {...props}>
          <path d="M5 7h14M5 12h10M5 17h6" strokeWidth={2.2} />
          <path d="M18 11v7m-2-2l2 2 2-2" />
        </svg>
      );
    case 'save-data':
      return (
        <svg {...props}>
          <path d="M5 4h11l3 3v13H5z" fill="#fff" fillOpacity={0.35} />
          <rect x="8" y="4" width="6" height="5" />
          <rect x="8" y="13" width="8" height="7" />
        </svg>
      );
    case 'data-sampler':
      return (
        <svg {...props}>
          <rect x="4" y="5" width="7" height="14" rx="1" fill="#333" fillOpacity={0.2} />
          <rect x="13" y="5" width="7" height="14" rx="1" strokeDasharray="2 1.5" />
          <path d="M4 10h7M4 14h7" />
        </svg>
      );
    case 'select-columns':
      return (
        <svg {...props}>
          <rect x="4" y="5" width="4.5" height="14" fill="#333" fillOpacity={0.3} />
          <rect x="10" y="5" width="4" height="14" strokeDasharray="2 1.5" />
          <rect x="15.5" y="5" width="4.5" height="14" fill="#333" fillOpacity={0.3} />
        </svg>
      );
    case 'select-rows':
      return (
        <svg {...props}>
          <rect x="4" y="5" width="16" height="4" fill="#333" fillOpacity={0.3} />
          <rect x="4" y="10.5" width="16" height="3.5" strokeDasharray="2 1.5" />
          <rect x="4" y="15.5" width="16" height="3.5" fill="#333" fillOpacity={0.3} />
        </svg>
      );
    case 'merge-data':
      return (
        <svg {...props}>
          <circle cx="9.5" cy="12" r="5.5" fill="#fff" fillOpacity={0.3} />
          <circle cx="14.5" cy="12" r="5.5" fill="#fff" fillOpacity={0.3} />
        </svg>
      );
    case 'impute':
      return (
        <svg {...props}>
          <rect x="4" y="5" width="16" height="14" rx="1" fill="#fff" fillOpacity={0.3} />
          <path d="M4 10h16M4 14.5h16M10 5v14" />
          <text x="15" y="13.5" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="#333" stroke="none">?</text>
        </svg>
      );
    case 'formula':
      return (
        <svg {...props}>
          <text x="12" y="16" textAnchor="middle" fontSize="13" fontStyle="italic" fontWeight="700" fill="#333" stroke="none">fx</text>
        </svg>
      );
    case 'discretize':
      return (
        <svg {...props}>
          <rect x="4" y="6" width="16" height="12" fill="#fff" fillOpacity={0.3} />
          <path d="M9.5 6v12M14.5 6v12" strokeWidth={2} />
          <circle cx="7" cy="12" r="1.2" fill="#333" stroke="none" />
          <circle cx="12" cy="12" r="1.2" fill="#333" stroke="none" />
          <circle cx="17" cy="12" r="1.2" fill="#333" stroke="none" />
        </svg>
      );
    case 'preprocess':
      return (
        <svg {...props}>
          <path d="M12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3L6.3 17.7" strokeWidth={2} />
        </svg>
      );
    case 'concatenate':
      return (
        <svg {...props}>
          <rect x="5" y="4" width="14" height="5.5" rx="1" fill="#fff" fillOpacity={0.35} />
          <rect x="5" y="14.5" width="14" height="5.5" rx="1" fill="#fff" fillOpacity={0.35} />
          <path d="M12 9.5v5M9.5 12h5" />
        </svg>
      );
    case 'scatter-plot':
      return (
        <svg {...props}>
          <path d="M5 19V5M5 19h14" />
          <circle cx="9" cy="15" r="1.6" fill="#333" stroke="none" />
          <circle cx="12" cy="12" r="1.6" fill="#333" stroke="none" />
          <circle cx="15" cy="9" r="1.6" fill="#333" stroke="none" />
          <circle cx="17" cy="13" r="1.6" fill="#333" stroke="none" />
          <circle cx="10" cy="8" r="1.6" fill="#333" stroke="none" />
        </svg>
      );
    case 'box-plot':
      return (
        <svg {...props}>
          <line x1="8" y1="5" x2="8" y2="19" />
          <rect x="5.5" y="8" width="5" height="7" fill="#fff" fillOpacity={0.5} />
          <line x1="5.5" y1="11.5" x2="10.5" y2="11.5" />
          <line x1="16" y1="6" x2="16" y2="18" />
          <rect x="13.5" y="9" width="5" height="6" fill="#fff" fillOpacity={0.5} />
          <line x1="13.5" y1="12" x2="18.5" y2="12" />
        </svg>
      );
    case 'distributions':
      return (
        <svg {...props}>
          <path d="M4 19h16" />
          <rect x="5" y="13" width="3" height="6" fill="#333" stroke="none" />
          <rect x="9" y="7" width="3" height="12" fill="#333" stroke="none" />
          <rect x="13" y="9" width="3" height="10" fill="#333" stroke="none" />
          <rect x="17" y="14" width="3" height="5" fill="#333" stroke="none" />
        </svg>
      );
    case 'tree-viewer':
    case 'tree':
      return (
        <svg {...props}>
          <circle cx="12" cy="5.5" r="2.2" fill="#333" stroke="none" />
          <circle cx="7" cy="13" r="2" fill="#333" stroke="none" />
          <circle cx="17" cy="13" r="2" fill="#333" stroke="none" />
          <circle cx="13.5" cy="19" r="1.8" fill="#333" stroke="none" />
          <circle cx="20" cy="19" r="1.8" fill="#333" stroke="none" />
          <path d="M12 7.5L7 11M12 7.5L17 11M17 15l-3.5 2.5M17 15l3 2.5" />
        </svg>
      );
    case 'bar-plot':
      return (
        <svg {...props}>
          <path d="M5 19V5M5 19h14" />
          <rect x="7" y="11" width="3" height="8" fill="#333" fillOpacity={0.6} />
          <rect x="11.5" y="7" width="3" height="12" fill="#333" fillOpacity={0.6} />
          <rect x="16" y="13" width="3" height="6" fill="#333" fillOpacity={0.6} />
        </svg>
      );
    case 'linear-regression':
      return (
        <svg {...props}>
          <line x1="5" y1="18" x2="19" y2="6" strokeWidth={2.2} />
          <circle cx="7" cy="14" r="1.4" fill="#333" stroke="none" />
          <circle cx="11" cy="15" r="1.4" fill="#333" stroke="none" />
          <circle cx="13" cy="9" r="1.4" fill="#333" stroke="none" />
          <circle cx="17" cy="10" r="1.4" fill="#333" stroke="none" />
        </svg>
      );
    case 'logistic-regression':
      return (
        <svg {...props}>
          <path d="M4 18 C 10 18, 10 6, 16 6 L 20 6" strokeWidth={2.2} />
          <path d="M4 18 L 7 18" strokeWidth={2.2} />
        </svg>
      );
    case 'knn':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="7" strokeDasharray="2.5 2" />
          <circle cx="12" cy="12" r="2" fill="#333" stroke="none" />
          <circle cx="9" cy="9" r="1.4" fill="#333" stroke="none" />
          <circle cx="15" cy="10" r="1.4" fill="#333" stroke="none" />
          <circle cx="14" cy="15" r="1.4" fill="#333" stroke="none" />
        </svg>
      );
    case 'random-forest':
      return (
        <svg {...props}>
          <path d="M8 18v-5M5 13l3-6 3 6z" fill="#333" fillOpacity={0.25} />
          <path d="M16 18v-5M13 13l3-6 3 6z" fill="#333" fillOpacity={0.25} />
          <path d="M12 19v-4M9.5 15l2.5-5 2.5 5z" fill="#333" fillOpacity={0.45} />
        </svg>
      );
    case 'naive-bayes':
      return (
        <svg {...props}>
          <text x="12" y="16" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#333" stroke="none">P(y|x)</text>
        </svg>
      );
    case 'predictions':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="7.5" fill="#fff" fillOpacity={0.35} />
          <circle cx="12" cy="12" r="4" />
          <circle cx="12" cy="12" r="1.4" fill="#333" stroke="none" />
        </svg>
      );
    case 'confusion-matrix':
      return (
        <svg {...props}>
          <rect x="5" y="5" width="6.5" height="6.5" fill="#333" fillOpacity={0.45} />
          <rect x="12.5" y="5" width="6.5" height="6.5" fill="#fff" fillOpacity={0.3} />
          <rect x="5" y="12.5" width="6.5" height="6.5" fill="#fff" fillOpacity={0.3} />
          <rect x="12.5" y="12.5" width="6.5" height="6.5" fill="#333" fillOpacity={0.45} />
        </svg>
      );
    case 'test-and-score':
      return (
        <svg {...props}>
          <path d="M5 12l4.5 4.5L19 7" strokeWidth={2.4} />
        </svg>
      );
    case 'roc-analysis':
      return (
        <svg {...props}>
          <path d="M5 19V5M5 19h14" />
          <path d="M5 19L19 5" strokeDasharray="2 2" strokeWidth={1.2} />
          <path d="M5 19 Q 7 7, 19 5" strokeWidth={2.1} />
        </svg>
      );
    case 'k-means':
      return (
        <svg {...props}>
          <circle cx="8" cy="9" r="1.6" fill="#333" stroke="none" />
          <circle cx="10.5" cy="7.5" r="1.4" fill="#333" stroke="none" />
          <circle cx="7" cy="12" r="1.4" fill="#333" stroke="none" />
          <circle cx="16.5" cy="15.5" r="1.6" fill="#333" stroke="none" />
          <circle cx="14" cy="17" r="1.4" fill="#333" stroke="none" />
          <circle cx="17.5" cy="12.5" r="1.4" fill="#333" stroke="none" />
          <path d="M10.5 14.5l3-5" strokeDasharray="2 2" />
        </svg>
      );
    case 'pca':
      return (
        <svg {...props}>
          <path d="M5 17L19 7M19 7l-3.5.5M19 7l-.8 3.4" strokeWidth={2} />
          <path d="M9 8l6 8" strokeWidth={1.6} />
        </svg>
      );
    case 'distances':
      return (
        <svg {...props}>
          <path d="M5 12h14M5 9v6M19 9v6M9.5 10.5v3M14.5 10.5v3" strokeWidth={1.8} />
        </svg>
      );
    case 'hierarchical-clustering':
      return (
        <svg {...props}>
          <path d="M6 19v-7h6v7M15 19v-4h4v4M9 12V6h8v9" />
        </svg>
      );
    case 'geo-map':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="8" fill="#fff" fillOpacity={0.35} />
          <ellipse cx="12" cy="12" rx="3.8" ry="8" />
          <line x1="4" y1="12" x2="20" y2="12" />
        </svg>
      );
    case 'import-images':
      return (
        <svg {...props}>
          <rect x="4" y="6" width="16" height="12" rx="1.5" fill="#fff" fillOpacity={0.35} />
          <circle cx="9" cy="10.5" r="1.5" fill="#333" stroke="none" />
          <path d="M5 17l4.5-4.5 3 3 2.5-2.5L19 17" />
        </svg>
      );
    case 'image-viewer':
      return (
        <svg {...props}>
          <rect x="4" y="5" width="7" height="6" rx="0.8" fill="#fff" fillOpacity={0.4} />
          <rect x="13" y="5" width="7" height="6" rx="0.8" fill="#fff" fillOpacity={0.4} />
          <rect x="4" y="13" width="7" height="6" rx="0.8" fill="#fff" fillOpacity={0.4} />
          <rect x="13" y="13" width="7" height="6" rx="0.8" fill="#fff" fillOpacity={0.4} />
        </svg>
      );
    case 'image-embedding':
      return (
        <svg {...props}>
          <rect x="4" y="6" width="8" height="12" rx="1" fill="#fff" fillOpacity={0.35} />
          <path d="M14 9h6M14 12h6M14 15h6" strokeWidth={2} />
        </svg>
      );
    case 'corpus':
      return (
        <svg {...props}>
          <rect x="5" y="4" width="14" height="16" rx="1.5" fill="#fff" fillOpacity={0.35} />
          <text x="12" y="15.5" textAnchor="middle" fontSize="11" fontWeight="700" fill="#333" stroke="none">a</text>
        </svg>
      );
    case 'corpus-viewer':
      return (
        <svg {...props}>
          <circle cx="11" cy="11" r="6" fill="#fff" fillOpacity={0.35} />
          <line x1="15.5" y1="15.5" x2="20" y2="20" strokeWidth={2.2} />
          <text x="11" y="14" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#333" stroke="none">a</text>
        </svg>
      );
    case 'preprocess-text':
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 4v3M12 17v3M4 12h3M17 12h3M6.3 6.3l2.1 2.1M15.6 15.6l2.1 2.1M17.7 6.3l-2.1 2.1M8.4 15.6l-2.1 2.1" />
        </svg>
      );
    case 'bag-of-words':
      return (
        <svg {...props}>
          <path d="M8.5 7h7l2.5 11.5a2 2 0 0 1-2 2.5H8a2 2 0 0 1-2-2.5L8.5 7z" fill="#fff" fillOpacity={0.4} />
          <path d="M9.5 7L8 4.5h8L14.5 7" />
          <text x="12" y="16.2" textAnchor="middle" fontSize="6" fontWeight="700" fill="#333" stroke="none">TF</text>
        </svg>
      );
    case 'word-cloud':
      return (
        <svg {...props}>
          <path d="M6 16h12a3.5 3.5 0 0 0 .5-6.95A5 5 0 0 0 8.5 8 4 4 0 0 0 6 16z" fill="#fff" fillOpacity={0.4} />
          <path d="M9 12.5h6M10.5 14.5h3" strokeWidth={1.4} />
        </svg>
      );
    case 'time-slice':
      return (
        <svg {...props}>
          <path d="M4 15l3-6 3 4 3-7 3 8 4-3" strokeWidth={1.8} />
          <rect x="9" y="4" width="6" height="16" fill="#333" fillOpacity={0.18} strokeDasharray="2 1.5" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <circle cx="12" cy="12" r="6" />
        </svg>
      );
  }
};
