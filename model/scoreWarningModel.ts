// Reference scorer for sentinel-warning-model.json (no dependencies).
// Usage: const prob = scoreWarningModel(model, { price_vs_sol_14d, from_peak_so_far, age_days });

type SplitNode = { f: number; t: number; l: number; r: number };
type LeafNode = { v: number };
type TreeNode = SplitNode | LeafNode;

export type WarningModel = {
  features: { name: string; clip: [number, number]; fillMissing: number }[];
  trees: TreeNode[][];
  cutoff: number;
};

export function scoreWarningModel(
  model: WarningModel,
  values: Record<string, number | null | undefined>,
): { probability: number; warn: boolean } {
  // 1. Fill missing values, then clip
  const x = model.features.map((feat) => {
    let v = values[feat.name];
    if (v === null || v === undefined || Number.isNaN(v)) v = feat.fillMissing;
    return Math.min(Math.max(v, feat.clip[0]), feat.clip[1]);
  });

  // 2-3. Walk every tree and add up the leaf values
  let raw = 0;
  for (const nodes of model.trees) {
    let i = 0;
    while (!("v" in nodes[i])) {
      const node = nodes[i] as SplitNode;
      i = x[node.f] <= node.t ? node.l : node.r;
    }
    raw += (nodes[i] as LeafNode).v;
  }

  // 4-5. Probability and warning
  const probability = 1 / (1 + Math.exp(-raw));
  return { probability, warn: probability >= model.cutoff };
}
