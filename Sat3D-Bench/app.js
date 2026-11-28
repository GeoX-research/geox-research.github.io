import { createSceneExplorer } from './scene-explorer.js';
import { initPageMotion } from './motion.js';

if (document.readyState === 'loading') await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
const $ = id => document.getElementById(id);
const scenes = window.SCENES;
const rawScenes = window.RAW_SCENES;
let language = 'en';
const explorers = [];
const abstract = {
  en: 'Generating a large-scale 3D urban scene from a single satellite image requires preserving scene-wide layout, surface appearance, and relative vertical structure. Visual plausibility alone does not establish fidelity to the corresponding environment, motivating evaluation against paired 3D references. We introduce Sat3D-Bench, a benchmark comprising 550 high-quality pairs of satellite images and textured 3D urban scenes curated from approximately 56K candidate 3D scenes. The selected scenes span 29 cities across five continents, with scene extents ranging from 100 to 1,000 m. Predictions and references are independently normalized and evaluated using fixed-view renderings, complete mesh surfaces, and relative-elevation maps. Eleven metrics are organized into appearance quality and geometry fidelity, covering visual quality, reference appearance agreement, surface distance, matching and coverage, input–shape alignment, and relative elevation. We systematically evaluate 22 generation methods to characterize their ability to recover large-scale urban scenes in terms of appearance, surface completeness, and relative vertical structure. Sat3D-Bench establishes a common foundation for method comparison and capability diagnosis, supporting research on single-image 3D generation for complex urban environments.',
  zh: '从单幅卫星影像生成大尺度三维城市场景，需要保留场景整体布局、表面外观和相对垂直结构。仅凭视觉上的合理性无法确定生成结果是否忠实于对应的真实环境，因此有必要使用配对三维参考进行评估。我们提出 Sat3D-Bench：从约 5.6 万个候选三维场景中筛选出 550 组高质量卫星影像与纹理三维城市场景，覆盖五大洲的 29 座城市，场景范围为 100–1,000 米。预测结果和参考场景分别独立归一化，并通过固定视角渲染、完整网格表面和相对高程图进行评估。11 项指标分为外观质量与几何保真度两组，涵盖视觉质量、参考外观一致性、表面距离、匹配与覆盖、输入与形状对齐以及相对高程。我们系统评估了 22 种生成方法，分析其在外观、表面完整度和相对垂直结构方面恢复大尺度城市场景的能力。Sat3D-Bench 为方法比较和能力诊断建立了共同基础，支持面向复杂城市环境的单图三维生成研究。'
};
const zh = {
  navExplore:'交互展示',navResearch:'研究内容',navResults:'实验结果',releaseNote:'Benchmark 数据将在论文接收后开源。',exploreButton:'Explore Demo',pairedScenes:'影像–三维场景对',cities:'城市 · 五大洲',sceneExtents:'场景尺度',methodsMetrics:'生成方法 × 评估指标',exploreHeading:'从 5.6 万对候选数据中筛选出的 550 对高质量影像–三维场景数据',realAssets:`${scenes.length} 对真实数据`,satelliteInput:'卫星影像输入',referenceLabel:'纹理三维参考场景',referenceTag:'数据集参考模型',texture:'纹理',geometry:'几何',normals:'法线',abstractHeading:'我们定义从单幅卫星影像生成大尺度纹理三维城市场景的任务，并构建 Sat3D-Bench 进行全面评估。',abstractAside:'从外观、表面完整度和相对垂直结构出发，为大尺度三维场景生成提供共同的评估基础。',abstractTitle:'摘要',frameworkHeading:'Sat3D-Bench 建立统一基准，评估卫星影像三维场景生成的外观质量与几何保真度。',frameworkIntro:'通过配对城市参考场景，将单幅卫星观测与统一的评价流程连接起来。',pipeline1:'单幅卫星影像',pipeline1Text:'向各生成方法提供相同的俯视影像输入。',pipeline2:'生成与归一化',pipeline2Text:'预测结果与参考场景独立归一化到共同场景空间。',pipeline3:'观测与评估',pipeline3Text:'使用 13 个固定视角、完整表面与相对高程图。',appearanceQuality:'外观质量',geometryFidelity:'几何保真度',metrics:'项指标',experimentsHeading:'当前方法的能力边界在哪里？',experimentsIntro:'论文表 2 比较了 22 种方法在 11 项指标上的表现。',finding1Kicker:'参考外观一致性',finding1Text:'在全部 22 种方法中取得最高 PSNR。',finding2Kicker:'表面覆盖',finding2Text:'Recall 最高；其 NCD 与 Sat3DGen 均为 0.042。',finding3Kicker:'表面匹配',finding3Text:'在论文比较中取得最高表面匹配 F-score。',subsetNote:'逐场景取均值；图像指标先对每场景 13 个视角取均值。',heatmapCaption:'论文图 7 · 各复杂度与尺度下的总体分数，直接引自论文。',analysisHeading:'令人信服的外观，只是其中一部分。',analysisText:'更好的外观或全局输入–形状对齐，不一定对应更好的几何结构。Sat2Density 与 Sat3DGen 的报告 NCD 均为 0.042，但恢复的参考表面比例差异明显。',recallLabel:'参考表面 Recall ↑ · 平均距离相同，完整度不同',scaleFinding:'在图 7 的所有复杂度与尺度分组中，Extend3D 的总体分数最高。高复杂度场景的性能通常较低，而尺度变化对各方法的影响有所不同。',datasetHeading:'多样的城市，多样的三维结构。',datasetIntro:'从约 56,000 个候选三维场景中筛选，经自动检查和人工复核评估几何、纹理与影像–场景对应关系，保留 550 组数据。',closingHeading:'走向忠实的城市三维生成。',footerText:'Benchmark 数据将在论文接收后开源。',backTop:'回到顶部 ↑'
};
Object.assign(zh, {
  "curationHeading": "我们从约 5.6 万个候选场景中筛选出 550 组高质量评估样本。",
  "curationCaption": "图 3. Sat3D-Bench 的采集与筛选流程。从 5.6 万组已配准的影像–三维场景对出发，通过城市场景选择和质量检查，筛选出 550 组高质量评估样本。",
  "rawHeading": "滤除的低质量数据",
  "rawCriteria": "城市结构信息不足，或存在几何缺失与截断、纹理模糊与缺失、影像–三维场景不对应等问题的数据，不适合作为高质量城市场景生成的评估参考。",
  "pipeline3Text": "我们通过外观质量（AQ）与几何保真度（GF）两大类、共 11 项含义互补的指标，综合评估模型生成的场景质量。",
  "heatmapCaption": "图 7. 不同场景复杂度和尺度下的总体分数。每个单元格对 11 项指标取平均，这些指标遵循 WorldScore [11] 并使用统一映射归一化至 [0, 100]。分数越高越好。归一化细节见补充材料。",
  "curation_overview": "Sat3D-Bench 包含从约 5.6 万个候选三维场景中筛选出的 550 组高质量评估样本。这些样本覆盖五大洲的 29 座城市。如图 3 所示，数据集构建包括场景采集、影像–三维场景配对和质量评估。图 4 展示了这些场景的布局、外观和垂直结构。",
  "curation_acquisition_heading": "场景采集与配对",
  "curation_acquisition": "候选场景通过倾斜航空影像的摄影测量重建 [14, 38]、使用 Blender 的人工建模 [1]，以及使用 Blosm 的地理空间数据辅助构建 [52] 获得。初步筛选得到约 5.6 万个候选场景。利用地理空间元数据检索对应的俯视影像，随后进行空间配准和配对匹配检查。裁剪范围被保留，用于按尺度开展分析。",
  "curation_quality_control_heading": "参考场景质量控制",
  "curation_quality_control": "质量控制检查每个参考场景的可用性及其与配对影像的对应关系。自动检查涵盖文件可读性、坐标是否为有限值、纹理可用性、裁剪范围和栅格有效性。人工审查检查场景覆盖、被截断的结构、纹理质量，以及影像与场景的对应关系。候选样本被保留、剔除或修正；修正后的样本接受相同的审查，最终形成 550 组评估样本。来源标识、署名信息及适用许可记录在发布元数据中。"
});
Object.assign(zh, {
  "analysisSourceHeading": "基准评估揭示的三项核心结论。",
  "analysisConclusion1": "图 7 进一步显示，高复杂度场景的总体分数通常较低，而不同场景尺度下的性能趋势即使在同一方法类别内也有所不同。",
  "analysisPoint1": "Extend3D [71] 在图 7 的每个复杂度和尺度分组中均获得最高的总体分数。TRELLIS [62] 和 Extend3D 在大尺度场景上的分数高于小尺度场景，而 InstantMesh 和 WonderWorld [72] 则表现出相反的趋势。",
  "analysisConclusion2": "更好的视觉质量、参考外观或全局输入–形状对齐，并不一定对应更好的几何保真度。",
  "analysisPoint2": "在卫星到三维方法中，Sat3DGen [43] 的参考外观表现优于 Sat2Density [40]，而 Sat2Density 取得更高的 Q-Align-I、F-score 和 Recall。在通用图像到三维生成方法以及场景与世界生成方法中，TRELLIS [62] 和 SceneGen [36] 分别取得最高的 Uni3D-I 和 ULIP-I 分数，而 Extend3D [71] 在参考外观、表面匹配和相对高程方面均优于二者。",
  "analysisConclusion3": "表 2 的几何结果表明，仅凭平均误差无法充分刻画场景恢复的准确性。",
  "analysisPoint3": "Sat2Density [40] 和 Sat3DGen [43] 报告的 NCD 均为 0.042，但其 Recall 分别为 0.333 和 0.124，表明平均距离相近时，参考表面的覆盖程度仍可能不同。类似地，TRELLIS [62] 的 AbsRel 低于 Sat3DGen，但 δ₁ 也更低，说明其平均相对高程误差更小，但准确恢复的高程所占比例更低。这些比较支持联合报告平均误差、表面覆盖和高程精度。"
});
const en = {};
document.querySelectorAll('[data-i18n]').forEach(el => en[el.dataset.i18n] = el.innerHTML);
Object.assign(en, {
  exploreButton: 'Explore Demo',
  realAssets: `${scenes.length} real scene pairs`,
});
function translate() {
  document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN';
  document.querySelectorAll('[data-i18n]').forEach(el => el.innerHTML = (language === 'zh' ? zh : en)[el.dataset.i18n] ?? en[el.dataset.i18n]);
  $('language').textContent = language === 'en' ? '中文' : 'EN';
  $('abstract-text').textContent = abstract[language];
  explorers.forEach(explorer => explorer.translate());
}
$('language').addEventListener('click', () => { language = language === 'en' ? 'zh' : 'en'; translate(); });
explorers.push(createSceneExplorer({ scenes, getLanguage: () => language, lazy: true }));
explorers.push(createSceneExplorer({ prefix: 'raw-', scenes: rawScenes, getLanguage: () => language, sceneParam: 'rawScene', referenceKind: 'raw', lazy: true }));
translate();
initPageMotion();
