// Budget Blueprint — seed figures for the fictional Alvarez household.
// Maya & Jordan Alvarez, renters, daughter Lily (4). Take-home pay $5,400/mo.
export const SEED = {
  household: {
    name: "Maya & Jordan Alvarez",
    detail: "Renters · Daughter Lily, 4",
    earners: [
      { name: "Jordan — warehouse supervisor", pay: 3300 },
      { name: "Maya — clinic receptionist, part-time", pay: 2100 }
    ]
  },
  categories: [
    { id: "housing",    label: "Housing",   note: "Rent $1,350 + utilities share", amount: 1500 },
    { id: "food",       label: "Food",      note: "Groceries + school lunches",    amount: 750 },
    { id: "transport",  label: "Transport", note: "One car, fuel + bus fares",     amount: 450 },
    { id: "bills",      label: "Bills",     note: "Phone, internet, insurance",    amount: 600 },
    { id: "fun",        label: "Fun",       note: "Lily's swim class + family day out", amount: 450 },
    { id: "savings",    label: "Savings",   note: "Straight to the savings goals", amount: 1650 }
  ],
  // 50/30/20 buckets: which categories count as needs / wants / savings.
  buckets: { needs: ["housing", "food", "transport", "bills"], wants: ["fun"], savings: ["savings"] },
  targets: { needs: 50, wants: 30, savings: 20 },
  cashOnHand: 850,
  scenarios: [
    { id: "car",     title: "Car repair",       kind: "once",    amount: 850,  month: 0,
      text: "The old hatchback needs a new clutch in December. One-off hit." },
    { id: "medical", title: "Medical bill",     kind: "once",    amount: 600,  month: 0,
      text: "Lily's ER visit after a playground fall. One-off hit in December." },
    { id: "bonus",   title: "Work bonus",       kind: "once",    amount: 1200, month: 0,
      text: "Jordan's year-end warehouse bonus lands in December. One-off gain." },
    { id: "jobloss", title: "Job loss — 2 months", kind: "income", amount: 5400, months: 2,
      text: "No pay at all for December and January. Spending keeps going." },
    { id: "baby",    title: "New baby",         kind: "monthly", amount: 420,
      text: "A second child arrives: nappies, formula and childcare add $420 every month." },
    { id: "moving",  title: "Moving house",     kind: "monthly", amount: 300,
      text: "A bigger flat nearer Lily's school costs $300 more rent every month." }
  ],
  months: ["Dec 2026","Jan 2027","Feb 2027","Mar 2027","Apr 2027","May 2027",
            "Jun 2027","Jul 2027","Aug 2027","Sep 2027","Oct 2027","Nov 2027"],
  goals: [
    { id: "emergency", title: "Emergency fund", target: 6000, saved: 2400,
      targetDate: "Dec 2027", monthsAway: 13,
      text: "Six months of bare essentials, for the month nobody plans for." },
    { id: "holiday",   title: "Family holiday", target: 1800, saved: 350,
      targetDate: "Aug 2027", monthsAway: 9,
      text: "A week at the coast — train tickets, a cabin, ice cream every day." },
    { id: "laptop",    title: "New laptop",     target: 900, saved: 120,
      targetDate: "Jun 2027", monthsAway: 7,
      text: "Maya's laptop is eight years old and dies if two tabs are open." }
  ]
};
