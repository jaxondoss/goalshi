# What moves the $10k estimate?

The midrange plan starts at **2.59%**. Testing a $5,000 price produces the largest increase in the chance of reaching the goal. It also drops expected MRR from $2,755 to $2,570. At that price only two clients are needed, but the assumed close rate drops from 19.09% to 8.91%. Check buyer demand before changing an offer.

## What each input changes

Each row starts from the same midrange plan in the calibration tests. Only one input changes. The percentages are model outputs rounded for comparison. They cannot be added together. The engine has no observed sales history to verify them.

| Input | Starting value | Scenario | Estimated chance | What matters |
|---|---|---|---|---|
| Monthly price | $2,500 | $5,000 | 9.45% | The client count drops from four to two. At $2,750 it stays at four and odds fall to 1.85%. |
| Warm leads | 10 | 20 | 7.86% | Each additional contact adds 0.4 expected meetings. Count unique people you can actually reach. |
| Case studies | 1 | 3 | 6.34% | Each adds five points to the starting close rate before the price adjustment. Use documented results. |
| Hours per day | 6.5 | 9 | 4.78% | Additional hours help sales and delivery. This is a daily average over the entire plan. |
| Share spent selling | 55% | 75% | 4.53% | Four clients still fit. At 80% only three fit, dropping the estimate to 1.54%. |
| Personalization | 4 | 3 | 2.85% | The shorter first message reaches more people and gives up some replies per person. |
| Setup hours per week | 2 | 0 | 2.80% | Setup time comes out before dividing hours between selling and delivery. |
| Outreach start | Day 2 | Day 1 | 2.74% | One more day helps outreach and onboarding. Earlier dates are retrospective scenarios. |
| Touches per lead | 4 | 3 | 2.74% | Three means the first message and two follow-ups. Extra touches use time that could reach new leads. |
| Niche | One narrow niche | One broad niche | 1.72% | The starting plan already has the strongest cold booking multiplier. Referrals stay unchanged. |
| Guarantee | On | Off | 1.61% | Turning it off removes four points from the base close rate. The model omits refund costs. |
| Warmed domains | Yes | No | 1.16% | New domains reduce expected cold meetings by 40%. Only mark domains ready when true. |

## What changed

1. **Outreach effort.** Previously level 1 and one touch always maximized meetings per hour. The model credited volume more than it penalized lower response. The new assumptions keep levels 3 and above intact. In the midrange plan, changing only personalization to 1 now gives 1.68% instead of 4.42%. Changing only touches to 1 gives 1.88% instead of 3.35%.
2. **Delivery time.** Dividing after multiplying avoids losing a whole client slot to rounding. For 30 days at 8 hours, no setup and 80% selling, exactly 48 hours remain. At $3,000 per client, four 12-hour onboardings fit. The all-in plan with those time settings now gives 20.28% instead of 6.08%.
3. **Small probabilities.** The model sums the upper tail directly for rare outcomes. The former subtraction could round a positive estimate to zero and hide every improvement.
4. **Suggestions.** Full range tests each available value. One step tests adjacent values or flips a switch. Both keep only gains that do not create or widen a delivery gap. Changes that still leave a gap are flagged. Each row shows the projected chance and the gain in percentage points.

## Which assumptions need evidence?

| Booking multiplier per cold contact | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 | Level 6 |
|---|---|---|---|---|---|---|
| Personalization, previous | 0.70 | 0.90 | 1.10 | 1.30 | 1.50 | n/a |
| Personalization, current | 0.40 | 0.75 | 1.10 | 1.30 | 1.50 | n/a |
| Touches, previous | 0.70 | 0.85 | 1.00 | 1.15 | 1.30 | 1.30 |
| Touches, current | 0.50 | 0.75 | 1.00 | 1.15 | 1.30 | 1.30 |

The first message takes 1 minute plus the personalization level in minutes. Each additional touch takes 30% of that time. **Level 3 and three touches win by construction** under these assumptions. They are hypotheses to test. The three original calibration results stay unchanged at the displayed precision.

The 0.6% cold booking rate, 40% warm booking rate, price response, 25% holiday discount, 35% delay discount and 70% penalty for too little delivery capacity are also assumptions. Expected MRR counts modeled signed business before the delivery penalty. The penalty affects the chance of reaching the target. The model also assumes warm leads are available without extra prospecting time.

To validate the model, record unique contacts, minutes spent, touches and booked calls by channel. Then track price quoted, signed monthly value, delivery hours and close date. Compare predicted outcomes with later results on separate weeks before replacing these assumptions.

## Reproduce the check

1. Run `npm test`. The sweep covers 122 input values including starting values, across four starting plans and four revenue targets. The original calibration tests are unchanged.
2. Run `npm run dev` and append `?P=2500&n=1&g=1&q=4&f=4&w=10&dw=1&h=6.5&s=55&i=2&d0=2&c=1` to the local app address.
3. Under **Ways to improve**, select **Full range**. Apply the $5,000 row and confirm two clients, 9.45% and $2,570 expected MRR. Choose **Undo** to restore four clients, 2.59% and $2,755.
4. Switch to **One step**. Neither adjacent price improves on $2,500, so the price row drops out. Increase the sales share to 80% and verify the delivery warning.
