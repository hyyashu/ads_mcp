/**
 * The free calculators at /calculators/<slug>: inputs, the formula, and the text around them. Pure data and arithmetic,
 * shared by the server pages (text, metadata) and the client calculator (inputs, results).
 */

export type Unit = "money" | "count" | "percent";
export interface CalcInput {
  key: string;
  label: string;
  unit: Unit;
  initial: number;
  hint?: string;
}
export interface CalcResult {
  label: string;
  value: string;
  note?: string;
}
export interface Calculator {
  slug: string;
  name: string;
  /** Page title (also the H1). */
  title: string;
  description: string;
  inputs: CalcInput[];
  compute: (v: Record<string, number>) => CalcResult[];
  formula: string;
  /** Paragraphs under the calculator. */
  explain: string[];
  example: string;
  faq: [string, string][];
  /** What to ask an AI app with JackOfAds to get this from live data, and the tools it uses. */
  ask: { prompt: string; tools: string[] };
}

const n2 = (x: number) => (Number.isFinite(x) ? x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "–");
const pct = (x: number) => (Number.isFinite(x) ? `${x.toLocaleString("en-US", { maximumFractionDigits: 2 })}%` : "–");
const ok = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);

export const CALCULATORS: Calculator[] = [
  {
    slug: "roas-calculator",
    name: "ROAS calculator",
    title: "ROAS calculator: return on ad spend",
    description: "Work out your return on ad spend (ROAS) from revenue and ad spend, as a ratio and a percentage, and what each unit of spend brings back.",
    inputs: [
      { key: "revenue", label: "Revenue from ads", unit: "money", initial: 12500 },
      { key: "spend", label: "Ad spend", unit: "money", initial: 2500 },
    ],
    compute: ({ revenue, spend }) => {
      const roas = ok(spend) ? revenue / spend : NaN;
      return [
        { label: "ROAS", value: Number.isFinite(roas) ? `${n2(roas)} : 1` : "–", note: "Revenue for every unit of ad spend." },
        { label: "ROAS as a percentage", value: pct(roas * 100) },
        { label: "Revenue left after ad spend", value: n2(revenue - spend), note: "Before product costs and other expenses." },
      ];
    },
    formula: "ROAS = revenue from ads ÷ ad spend",
    explain: [
      "Return on ad spend (ROAS) says how much revenue your ads brought in for each unit you spent on them. A ROAS of 4 : 1 (400%) means every 1 spent returned 4 in revenue.",
      "ROAS only counts revenue the ad platform attributes to your ads, so it depends on your conversion tracking and attribution settings. It also ignores product costs: a high ROAS can still lose money on low-margin products. Compare it with your break-even ROAS.",
    ],
    example: "A campaign spent 2,500 and its conversions were worth 12,500. ROAS = 12,500 ÷ 2,500 = 5.00 : 1, or 500%.",
    faq: [
      ["What is a good ROAS?", "It depends on your margins. A ROAS is only good if it is above your break-even ROAS (1 ÷ profit margin). With a 25% margin you need at least 4 : 1 to break even on the ads alone."],
      ["Is ROAS the same as ROI?", "No. ROAS uses revenue; ROI uses profit after all costs. ROAS is easier to measure per campaign; ROI tells you whether the business makes money."],
      ["Where do the numbers come from?", "Google Ads reports conversion value and cost per campaign; Meta Ads reports purchase value and amount spent. Use the same period and attribution for both numbers."],
    ],
    ask: { prompt: "What was the ROAS of each campaign last month? Which ones are below 3 : 1?", tools: ["get_campaign_performance", "get_meta_campaign_performance"] },
  },
  {
    slug: "break-even-roas-calculator",
    name: "Break-even ROAS calculator",
    title: "Break-even ROAS calculator",
    description: "Find the minimum ROAS your ads need to break even from your profit margin, and the ROAS you need to hit a profit target.",
    inputs: [
      { key: "margin", label: "Profit margin before ad costs", unit: "percent", initial: 30, hint: "Price minus product, shipping and fees, as a share of price." },
      { key: "target", label: "Profit you want to keep after ads", unit: "percent", initial: 10, hint: "As a share of revenue. 0 for break-even only." },
    ],
    compute: ({ margin, target }) => {
      const be = ok(margin) ? 100 / margin : NaN;
      const room = margin - target;
      const t = room > 0 ? 100 / room : NaN;
      return [
        { label: "Break-even ROAS", value: Number.isFinite(be) ? `${n2(be)} : 1` : "–", note: "Below this, ads lose money." },
        { label: "Target ROAS for your profit goal", value: Number.isFinite(t) ? `${n2(t)} : 1` : "–", note: room > 0 ? undefined : "Your profit goal must be below your margin." },
        { label: "Highest ad cost of sale (ACoS) to break even", value: pct(margin) },
      ];
    },
    formula: "Break-even ROAS = 1 ÷ profit margin. Target ROAS = 1 ÷ (profit margin − profit goal)",
    explain: [
      "Every sale leaves a margin after product costs, shipping and payment fees. Ads must cost less than that margin, or each sale loses money. Break-even ROAS is the ROAS where ad cost equals the margin exactly.",
      "Use it to set targets: a target ROAS bid strategy, or a rule for pausing campaigns, should sit above break-even ROAS plus the profit you want to keep.",
    ],
    example: "With a 30% margin, break-even ROAS = 1 ÷ 0.30 = 3.33 : 1. To keep 10% of revenue as profit, you need 1 ÷ (0.30 − 0.10) = 5.00 : 1.",
    faq: [
      ["What margin should I use?", "Revenue minus everything a sale costs except advertising: product or service cost, shipping, payment fees and returns. Use an average across what the ads sell."],
      ["Why does a small margin need such a high ROAS?", "Because the ads have to be paid from the margin. With a 10% margin, every 1 of ad spend must bring 10 in revenue just to break even."],
    ],
    ask: { prompt: "Our margin is 30%. Which campaigns are below a break-even ROAS of 3.33 in the last 30 days?", tools: ["get_campaign_performance"] },
  },
  {
    slug: "cpc-calculator",
    name: "CPC calculator",
    title: "CPC calculator: cost per click",
    description: "Calculate cost per click (CPC) from ad spend and clicks, and how many clicks a budget buys at that CPC.",
    inputs: [
      { key: "spend", label: "Ad spend", unit: "money", initial: 1800 },
      { key: "clicks", label: "Clicks", unit: "count", initial: 1200 },
      { key: "budget", label: "Next month's budget", unit: "money", initial: 2500 },
    ],
    compute: ({ spend, clicks, budget }) => {
      const cpc = ok(clicks) ? spend / clicks : NaN;
      return [
        { label: "Cost per click", value: n2(cpc) },
        { label: "Clicks the budget buys at this CPC", value: Number.isFinite(cpc) && cpc > 0 ? Math.floor(budget / cpc).toLocaleString("en-US") : "–" },
      ];
    },
    formula: "CPC = ad spend ÷ clicks",
    explain: [
      "Cost per click is what you paid, on average, for each click on your ads. In auctions like Google Ads you set a maximum CPC (or let smart bidding set it); the actual CPC is usually lower.",
      "CPC alone does not say whether clicks are worth it. Pair it with your conversion rate: cost per acquisition = CPC ÷ conversion rate.",
    ],
    example: "1,800 spent for 1,200 clicks: CPC = 1,800 ÷ 1,200 = 1.50. A budget of 2,500 buys about 1,666 clicks at that CPC.",
    faq: [
      ["Why is my actual CPC lower than my max CPC?", "In Google Ads you usually pay just enough to beat the next ad in the auction, adjusted for ad quality, not your full maximum bid."],
      ["How do I lower CPC?", "Better ad relevance and landing pages raise Quality Score, which lowers the price per click. Negative keywords stop paying for clicks that never convert."],
    ],
    ask: { prompt: "Which keywords have the highest CPC and no conversions in the last 30 days?", tools: ["get_keyword_performance", "analyze_wasted_spend"] },
  },
  {
    slug: "ctr-calculator",
    name: "CTR calculator",
    title: "CTR calculator: click-through rate",
    description: "Calculate click-through rate (CTR) from clicks and impressions, and how many more clicks a better CTR would bring.",
    inputs: [
      { key: "clicks", label: "Clicks", unit: "count", initial: 340 },
      { key: "impressions", label: "Impressions", unit: "count", initial: 9800 },
      { key: "goal", label: "CTR you want to reach", unit: "percent", initial: 5 },
    ],
    compute: ({ clicks, impressions, goal }) => {
      const ctr = ok(impressions) ? (clicks / impressions) * 100 : NaN;
      const more = ok(impressions) ? (impressions * goal) / 100 - clicks : NaN;
      return [
        { label: "Click-through rate", value: pct(ctr) },
        { label: "Extra clicks at your goal CTR", value: Number.isFinite(more) ? Math.max(0, Math.round(more)).toLocaleString("en-US") : "–", note: "From the same impressions." },
      ];
    },
    formula: "CTR = clicks ÷ impressions × 100",
    explain: [
      "Click-through rate is the share of people who saw your ad and clicked it. It shows how relevant your ad looks for the searches or audiences it reaches.",
      "A low CTR on search ads often means the ad shows for searches it does not match: check search terms and add negative keywords before rewriting the ad.",
    ],
    example: "340 clicks from 9,800 impressions: CTR = 340 ÷ 9,800 × 100 = 3.47%. At 5% the same impressions would bring 490 clicks, 150 more.",
    faq: [
      ["Is a higher CTR always better?", "Usually, but not if the extra clicks do not convert. A broad, catchy ad can raise CTR and cost while bringing the wrong visitors."],
      ["Does CTR affect cost?", "On Google Ads, expected CTR is part of Quality Score, which affects ad rank and what you pay per click."],
    ],
    ask: { prompt: "Which ads have a CTR below 2% this month, and what search terms do they show for?", tools: ["get_ad_performance", "analyze_search_terms"] },
  },
  {
    slug: "cpa-calculator",
    name: "CPA calculator",
    title: "CPA calculator: cost per acquisition",
    description: "Calculate cost per acquisition (CPA) from ad spend and conversions, and the conversion rate behind it.",
    inputs: [
      { key: "spend", label: "Ad spend", unit: "money", initial: 3000 },
      { key: "conversions", label: "Conversions", unit: "count", initial: 75 },
      { key: "clicks", label: "Clicks", unit: "count", initial: 2000 },
    ],
    compute: ({ spend, conversions, clicks }) => [
      { label: "Cost per acquisition", value: n2(ok(conversions) ? spend / conversions : NaN) },
      { label: "Conversion rate", value: pct(ok(clicks) ? (conversions / clicks) * 100 : NaN) },
      { label: "Cost per click", value: n2(ok(clicks) ? spend / clicks : NaN) },
    ],
    formula: "CPA = ad spend ÷ conversions",
    explain: [
      "Cost per acquisition is what one conversion (a sale, a lead, a sign-up) cost you in ad spend. It is the number to compare with what a customer is worth.",
      "CPA = CPC ÷ conversion rate, so you can lower it two ways: pay less per click, or convert more of the clicks you get.",
    ],
    example: "3,000 spent for 75 conversions: CPA = 3,000 ÷ 75 = 40.00. With 2,000 clicks the conversion rate is 3.75% and CPC is 1.50.",
    faq: [
      ["What is a good CPA?", "One that is below what a conversion is worth to you: the profit of a sale, or the value of a lead times the share of leads that become customers."],
      ["Why did my CPA jump?", "Usually a change in conversion rate (tracking, landing page, offer) or in CPC (competition, bids, budget). Compare both for the two periods."],
    ],
    ask: { prompt: "Why did cost per conversion go up on the Brand campaign this week?", tools: ["explain_performance_anomaly"] },
  },
  {
    slug: "wasted-ad-spend-calculator",
    name: "Wasted ad spend calculator",
    title: "Wasted ad spend calculator",
    description: "Estimate how much of your search ad budget goes to search terms that never convert, per month and per year.",
    inputs: [
      { key: "spend", label: "Monthly search ad spend", unit: "money", initial: 8000 },
      { key: "share", label: "Share of spend on non-converting search terms", unit: "percent", initial: 20, hint: "Cost of search terms with no conversions ÷ total search cost, from your search terms report." },
      { key: "recover", label: "Share of that waste you could block", unit: "percent", initial: 60 },
    ],
    compute: ({ spend, share, recover }) => {
      const waste = (spend * share) / 100;
      const saved = (waste * recover) / 100;
      return [
        { label: "Wasted per month", value: n2(waste) },
        { label: "Wasted per year", value: n2(waste * 12) },
        { label: "Saved per year with negative keywords", value: n2(saved * 12), note: "If the blocked spend is not replaced by other non-converting clicks." },
      ];
    },
    formula: "Wasted spend = search ad spend × share of spend on search terms with no conversions",
    explain: [
      "Broad and phrase match keywords show your ads for searches you never chose. Some of those searches never convert, but you still pay for every click. That is wasted spend.",
      "The fix is to read the search terms report regularly and add the non-converting, irrelevant terms as negative keywords. Leave terms with too few clicks to judge.",
    ],
    example: "8,000 a month with 20% on non-converting terms wastes 1,600 a month, 19,200 a year. Blocking 60% of it saves 11,520 a year.",
    faq: [
      ["Is every non-converting search term waste?", "No. Some need more clicks before they convert, and some help other conversions. Look at terms with enough clicks and clearly irrelevant intent first."],
      ["How often should I check search terms?", "Weekly for large accounts, at least monthly for small ones. It is the task most often skipped because it is slow by hand."],
    ],
    ask: { prompt: "How much did I waste on non-converting search terms in the last 30 days? Block the top 10 as phrase negatives.", tools: ["analyze_wasted_spend", "add_negative_keywords"] },
  },
];

export const calculatorBySlug = (slug: string) => CALCULATORS.find((c) => c.slug === slug);
