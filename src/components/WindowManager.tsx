import React from 'react';
import { useOrangeStore } from '../store/useOrangeStore';
import { FloatingWindow } from './FloatingWindow';
import {
  DataInfoWidget,
  DataTableWidget,
  DatasetsWidget,
  FeatureStatisticsWidget,
  FileWidget,
  PaintDataWidget,
  RankWidget,
  SaveDataWidget,
  WidgetProps,
} from '../widgets/DataWidgets';
import {
  ConcatenateWidget,
  DataSamplerWidget,
  DiscretizeWidget,
  FormulaWidget,
  ImputeWidget,
  MergeDataWidget,
  PreprocessWidget,
  SelectColumnsWidget,
  SelectRowsWidget,
} from '../widgets/TransformWidgets';
import {
  BarPlotWidget,
  BoxPlotWidget,
  DistributionsWidget,
  ScatterPlotWidget,
  TreeViewerWidget,
} from '../widgets/VisualizeWidgets';
import {
  KNNWidget,
  LinearRegressionWidget,
  LogisticRegressionWidget,
  NaiveBayesWidget,
  RandomForestWidget,
  TreeWidget,
} from '../widgets/ModelWidgets';
import {
  ConfusionMatrixWidget,
  PredictionsWidget,
  ROCAnalysisWidget,
  TestAndScoreWidget,
} from '../widgets/EvaluateWidgets';
import {
  DistancesWidget,
  HierarchicalClusteringWidget,
  KMeansWidget,
  PCAWidget,
} from '../widgets/UnsupervisedWidgets';
import {
  BagOfWordsWidget,
  CorpusViewerWidget,
  CorpusWidget,
  GeoMapWidget,
  ImageEmbeddingWidget,
  ImageViewerWidget,
  ImportImagesWidget,
  PreprocessTextWidget,
  TimeSliceWidget,
  WordCloudWidget,
} from '../widgets/AddonWidgets';

const WIDGET_COMPONENTS: Record<string, React.FC<WidgetProps>> = {
  file: FileWidget,
  'csv-import': FileWidget,
  datasets: DatasetsWidget,
  'data-table': DataTableWidget,
  'feature-statistics': FeatureStatisticsWidget,
  'data-info': DataInfoWidget,
  'paint-data': PaintDataWidget,
  rank: RankWidget,
  'save-data': SaveDataWidget,

  'data-sampler': DataSamplerWidget,
  'select-columns': SelectColumnsWidget,
  'select-rows': SelectRowsWidget,
  'merge-data': MergeDataWidget,
  impute: ImputeWidget,
  formula: FormulaWidget,
  discretize: DiscretizeWidget,
  preprocess: PreprocessWidget,
  concatenate: ConcatenateWidget,

  'scatter-plot': ScatterPlotWidget,
  'box-plot': BoxPlotWidget,
  distributions: DistributionsWidget,
  'tree-viewer': TreeViewerWidget,
  'bar-plot': BarPlotWidget,

  'linear-regression': LinearRegressionWidget,
  'logistic-regression': LogisticRegressionWidget,
  knn: KNNWidget,
  tree: TreeWidget,
  'random-forest': RandomForestWidget,
  'naive-bayes': NaiveBayesWidget,

  predictions: PredictionsWidget,
  'confusion-matrix': ConfusionMatrixWidget,
  'test-and-score': TestAndScoreWidget,
  'roc-analysis': ROCAnalysisWidget,

  'k-means': KMeansWidget,
  pca: PCAWidget,
  distances: DistancesWidget,
  'hierarchical-clustering': HierarchicalClusteringWidget,

  'geo-map': GeoMapWidget,
  'import-images': ImportImagesWidget,
  'image-viewer': ImageViewerWidget,
  'image-embedding': ImageEmbeddingWidget,
  corpus: CorpusWidget,
  'corpus-viewer': CorpusViewerWidget,
  'preprocess-text': PreprocessTextWidget,
  'bag-of-words': BagOfWordsWidget,
  'word-cloud': WordCloudWidget,
  'time-slice': TimeSliceWidget,
};

export const WindowManager: React.FC = () => {
  const { openWindows, nodes, updateNodeSettings } = useOrangeStore();

  return (
    <>
      {openWindows.map((win) => {
        const node = nodes.find((n) => n.id === win.nodeId);
        if (!node) return null;
        const Comp = WIDGET_COMPONENTS[node.data.widgetType];
        return (
          <FloatingWindow key={win.nodeId} win={win}>
            {Comp ? (
              <Comp
                nodeId={win.nodeId}
                settings={node.data.settings || {}}
                onUpdateSettings={(partial) => updateNodeSettings(win.nodeId, partial)}
              />
            ) : (
              <div className="p-4 text-[#777]">Widget UI not available: {node.data.widgetType}</div>
            )}
          </FloatingWindow>
        );
      })}
    </>
  );
};
