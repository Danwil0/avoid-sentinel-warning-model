# AVOID Sentinel warning model

I built this model for AVOID Sentinel as part of the CoinGecko × Superteam Long Tail hackathon. It estimates the chance that a Solana meme token will close at or below 10% of its peak 7–21 days after a weekly observation.

I trained a small LightGBM model on 35,756 weekly observations from 2,302 tokens. It uses the token’s 14-day return relative to SOL, its drawdown from the highest daily close so far, and its age in days since the first CoinGecko daily price.

## Results

I chose a 9.77% cutoff using only data before 10 September 2025, then tested it on 17,015 observations from 1 October 2025 onward. Of those, 2,111 were followed by a collapse in the target window.

| Method | Positive windows flagged | False alarm rate |
| --- | ---: | ---: |
| Drawdown rule | 1,333 of 2,111 (63.1%) | 27.6% |
| LightGBM | 1,545 of 2,111 (73.2%) | 27.7% |

The exported model uses a **12.25% cutoff** chosen from out-of-fold predictions across the full dataset. The [notebook](notebooks/Sentinel_Warning_Model.ipynb) shows both evaluations.

## Score a token

Run this from the repository root with Node.js 22.6+ and TypeScript support enabled.

```sh
node --experimental-strip-types --input-type=module -e "
import { readFileSync } from 'node:fs';
import { scoreWarningModel } from './model/scoreWarningModel.ts';
const model = JSON.parse(readFileSync('model/sentinel-warning-model.json', 'utf8'));
console.log(scoreWarningModel(model, {
  price_vs_sol_14d: -0.31,
  from_peak_so_far: -0.82,
  age_days: 26
}));
"
```

This example returns a probability of about **37%** and `warn: true`. Use daily closes and express changes as fractions. Only score listed tokens with at least 14 days of price history and a known age and drawdown. Skip tokens that have already fallen 90% or more from their peak.

The training sample excludes observations less than seven days before a collapse. A low estimate says little about the next six days. The model also underestimated risk during the market downturn in early 2025.

## Training

The notebook includes saved evaluation results. To retrain, install the packages in [requirements.txt](requirements.txt), place the separate Ledger exports (`panel.csv`, `study-windows.csv`, `tokens.csv`, and `thresholds.json`) in `data/`, and run the notebook from `notebooks/`. The [model JSON](model/sentinel-warning-model.json) and [TypeScript scorer](model/scoreWarningModel.ts) work independently of the training files.

[Data by CoinGecko API](https://www.coingecko.com/en/api)
