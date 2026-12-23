# What a month on the road pays

The first clue was the till. A trader who repaid a loan could have 95 cents left over. Every sale after that failed an integer check. In the risk scenario that cost an average of 75.3 rejected sales per run. Checking the total in cents brought it to zero across all five scenarios. Two encounters also offered a free escape. They had success and failure effects but no roll. Both now use the same 70% chance as the other Run Away choices.

## Repeat the experiment

Run these from the project root with Bun. The arguments are runs per policy, first seed and local clock hour. Each line runs 1,250 games.

```sh
bun run balance 250 1 12 > noon.json
bun run balance 250 1001 21 > night.json
```

The script uses the player reducer, arrival quotes, encounter director, rank and final valuation. Supply and demand are drawn afresh at each stop. The clock stays fixed. A random trader takes a random route and random choices. The others cycle through six stops, starting at Redfern, and sell profitable lines or liquidate on day 30.

- Margin buys up to 130% of base price and gets contacts first.
- Risk borrows $1,400, prioritises storage, buys without a price ceiling and tries to clear the loan from day three.
- Quiet takes up to four at a time under a 110% ceiling and buys transport first.
- Borrow gives the margin trader $4,500 on credit and defers repayment until at least day nine.

These are synthetic strategies. Combat results use a seeded coin toss in place of the reflex game and have no cash award. Escape attempts and successful escapes are separate. Do not use this to infer human win rates.

## Noon results

Same 250 seeds per row. The baseline uses the rules at e6e462b and the same valuation. Worth is cash plus local closing stock value and half gear cost, less debt. Dollar medians are rounded. Baron means final top rank.

| Policy | Old worth | New worth | Old Baron | New Baron | New negative worth |
| --- | ---: | ---: | ---: | ---: | ---: |
| Random | $3,308 | $2,899 | 36.4% | 2% | 0% |
| Margin | $7,394 | $5,709 | 99.6% | 71.2% | 0% |
| Risk | $3,487 | $3,074 | 9.2% | 6.8% | 39.2% |
| Quiet | $3,831 | $6,116 | 75.2% | 77.6% | 0% |
| Borrow | −$5,957 | −$8,139 | 100% | 30.8% | 68.4% |

We kept 30 days. The first promotion target was days 3–8 and the medians were 3–6. Margin bought its first gear on day three, reached Area Operator on day 16 and Statewide Pest on day 23 at the median. That leaves a week to chase Baron. The targets were under 20% Baron for random and 20–85% for margin. Gear now contributes 1.5 points per step. After day ten, outstanding debt and Heat over 45 slow progression. See `src/store/progression.ts` for thresholds and shop costs.

The distance premium stops at 46% and the night premium falls to ten points. Local demand minus supply moves each quote by 0.004 times its volatility per point of difference. A festival still adds 25%. At 0.003 the delayed borrower finished underwater 82% of the time. At 0.006 with a 42% distance cap the quiet trader pulled $1,418 ahead of margin. The chosen settings give quiet a $407 lead at noon. In the independent night sample margin led $6,258 to $5,637. Both seeds and clock changed, so that reversal alone cannot measure the effect of night.

Most traders should finish solvent except in the delayed repayment stress test. That held, but debt remains punishing. Borrow had an $8,540 upside at the 90th percentile and a −$10,834 result at the 10th. The target of 25–75% capacity utilisation missed for margin, quiet and risk at 16.6%, 18% and 17.4%. They often spend all their cash before filling a bag. Risk also finished with only four Heat at the median. Test cheaper bulk orders and earlier gear purchases before expanding capacity again.

## Reading a run

Distributions give minimum, p10, median, p90, maximum and mean. A zero day means the milestone never occurred before closing. Final rank includes the last trip. Averages of binary flags are frequencies. Insolvent means negative worth, stranded means no cash or stock at closing, and spiral means outstanding debt exceeded 150% of principal. Margin counts realised trading profit. Opportunities count profitable held lines. Loaded is mean occupied capacity.

Event totals cover 29 playable arrivals per run. Across policies 3,584–3,921 of 7,250 stops passed without an encounter. Divide danger by exposure within the same zero-based tier and Heat band to get a threat rate. Hot starts at 50. Major counts promotions and returning characters. Edit weights in `src/store/director.ts` and quotes in `src/store/marketSlice.ts`.

Open `/?debug=true`, select **Debug** and expand **Test a trip**. Change the stop, day, cash, Cred, Heat and festival setting. Replace the trip to see a sample quote with its inputs. Use **Force tier** to compare encounter weights. Disabled choices show why they are unavailable. This session leaves the normal save alone.
