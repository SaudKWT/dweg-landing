/*
 * KOC portal kit: ALL the content of the portal is in this file.
 * To add a dashboard, change a figure or change the title, edit this file only.
 *
 * The sidebar, the home page, the search and the shell all read this one list.
 */
window.KOC_DATA = {
  portal: {
    /* The name shows in the top bar, the sidebar and the browser tab. */
    name: "Insights Portal",
    company: "Kuwait Oil Company",
    directorate: "Exploration & Drilling – Directorate",
    /* The large title on the home page. One entry is one line. The type of unit is after the dash: Directorate, Group, Team or Unit. */
    title: ["Drilling & Workover", "Engineering – Group"],
    homePage: "index.html",
    /* The dashboards that a new user sees in "My dashboards". Each user can change them. Six maximum. */
    defaultPins: ["planning-v6-4", "planning-v6-3", "planning-v6-2", "planning-v6-1", "drilling-v6-4", "drilling-v6-3"],
    /*
     * Where the links are, for a new user. Each user can change it with the button in the top bar.
     *   "rail"  a sidebar at the left. On the home page it is a thin strip of icons that opens on hover.
     *   "bar"   a bar that floats at the bottom and stays there as the page scrolls
     */
    homeLinks: "rail",
    /*
     * The sidebar next to a dashboard, for a new user: "closed" is the same thin strip as on the home page,
     * "open" is the full sidebar. Each user can change it.
     */
    sidebar: "closed",
    /* Set to false to stop the movement in the picture on the home page. */
    heroMotion: true,
    /*
     * The picture on the home page, in percent.
     *   opacity   100 is full colour. A lower value is more quiet.
     *   others    100 is the normal quantity, 0 is none, 200 is two times as much.
     *             hills is the number of contour lines on the land.
     */
    hero: { opacity: 50, rigs: 90, wells: 155, stations: 130, hills: 70 },
    /*
     * Where each type of link opens:
     *   "shell"  in the middle of the portal. The top bar and the sidebar stay in place.
     *   "tab"    in a new tab. Use this for a server that does not permit frames.
     * One link can be different: add open: "tab" or open: "shell" to that link below.
     */
    openIn: { "power-bi": "shell", html: "shell", sharepoint: "tab", "web-app": "tab" },
  },

  /*
   * KPI cards.
   *   status  "good" = on target, "watch" = close, "poor" = off target, "none" = no target
   *   detail  the id of a section below. The card opens it.
   *   trend   optional list of earlier values, oldest first. Delete it to hide the line.
   *   trendLabels   optional names for the trend values, such as ["Apr", "May"]. They show in the card on hover.
   * SAMPLE DATA: replace the values, then set sample to false to remove the label.
   */
  kpis: {
    sample: true,
    updated: "Updated daily",
    groups: [
      { name: "Drilling", items: [
        { id: "wells-delivered", detail: "drilling", label: "Wells Delivered", value: 100, decimals: 0, unit: "", status: "none", trend: [78, 82, 81, 87, 91, 94, 97, 100] },
        { id: "new-wells", detail: "drilling", label: "New Wells", value: 80, decimals: 0, unit: "", status: "none", trend: [63, 66, 65, 70, 73, 75, 78, 80] },
        { id: "sidetracks", detail: "drilling", label: "Sidetracks", value: 20, decimals: 0, unit: "", status: "none", trend: [16, 17, 15, 17, 18, 19, 19, 20] },
        { id: "drilling-rate", detail: "rate", label: "Drilling Rate Improvement", value: 12.5, decimals: 1, unit: "%", status: "good", trend: [6.1, 7.2, 8.4, 8.0, 9.6, 10.8, 11.7, 12.5] },
        { id: "drilling-npt", detail: "drilling", label: "Drilling NPT", value: 15.0, decimals: 1, unit: "%", status: "watch", trend: [19.2, 18.5, 17.8, 18.1, 16.7, 15.9, 15.3, 15.0] },
        { id: "well-quality", detail: "drilling", label: "Well Quality Index", value: 70, decimals: 0, unit: "%", status: "poor", trend: [75, 74, 74, 72, 73, 71, 71, 70] },
      ] },
      { name: "Workover", items: [
        { id: "workover-jobs", detail: "workover", label: "Workover Jobs", value: 250, decimals: 0, unit: "", status: "none", trend: [200, 207, 214, 220, 228, 235, 243, 250] },
        { id: "standard-duration", detail: "workover", label: "In Standard Duration", value: 80.0, decimals: 1, unit: "%", status: "watch", trend: [76, 76.8, 76.4, 77.9, 78.6, 79.7, 79.3, 80] },
        { id: "standby-days", detail: "workover", label: "Stand-By Days", value: 400, decimals: 0, unit: "", status: "poor", trend: [318, 330, 347, 354, 368, 381, 389, 400] },
        { id: "wo-rate", detail: "workover", label: "WO Rate Improvement", value: 10.0, decimals: 1, unit: "%", status: "watch", trend: [5.1, 6, 6.4, 7.5, 8, 9, 9.4, 10] },
        { id: "workover-npt", detail: "workover", label: "Workover NPT", value: 8, decimals: 0, unit: "%", status: "good", trend: [11, 11, 10, 10, 9, 9, 8, 8] },
        { id: "water-shutoff", detail: "water", label: "Water Shut-Off Rate", value: 60.0, decimals: 1, unit: "%", status: "poor", trend: [65, 64.2, 63.8, 63.1, 62.3, 61.4, 60.7, 60] },
      ] },
    ],
  },

  /*
   * The sections below the KPI cards. A KPI card with a detail value opens its section.
   *   links   ids of dashboards that show next to the section title
   *   rows    each row is a list of cards. A card has a chart, a table or a share.
   *   grow    2 makes a card two times as wide as the others in its row
   *   chart   the same options as KOC.chart (see AI-GUIDE.md)
   * SAMPLE DATA: replace the values, then set sample to false to remove the label.
   */
  details: {
    sample: true,
    sections: [
      {
        id: "company", title: "Company and group",
        figures: [
          {label: "Crude production", value: 2.41, decimals: 2, unit: "mb/d", change: {value: 1.7, unit: "%", text: "from last month", good: true}, trend: [2.31, 2.33, 2.32, 2.35, 2.36, 2.34, 2.37, 2.38, 2.37, 2.39, 2.37, 2.41]},
          {label: "Sustainable capacity", value: 3.15, decimals: 2, unit: "mb/d", change: {value: 0.05, unit: " mb/d", text: "from last year", good: true}, trend: [3.05, 3.06, 3.06, 3.08, 3.09, 3.1, 3.1, 3.11, 3.12, 3.13, 3.14, 3.15]},
          {label: "Gas production", value: 1540, decimals: 0, unit: "MMscf/d", change: {value: 3.2, unit: "%", text: "from last month", good: true}, trend: [1402, 1418, 1431, 1440, 1455, 1462, 1470, 1486, 1497, 1511, 1492, 1540]},
          {label: "Lost-time injury frequency", value: 0.12, decimals: 2, unit: "", change: {value: -0.03, unit: "", text: "from last year", good: true}, trend: [0.18, 0.17, 0.17, 0.16, 0.16, 0.15, 0.15, 0.14, 0.14, 0.13, 0.13, 0.12]},
        ],
        cards: [
          {label: "Active rigs", value: 24, decimals: 0, unit: "", change: {value: 2, unit: "", text: "from last month", good: null}, trend: [19, 20, 20, 21, 22, 22, 21, 22, 23, 22, 22, 24]},
          {label: "Average days for a well", value: 18.4, decimals: 1, unit: "d", change: {value: -1.2, unit: " d", text: "from last quarter", good: true}, trend: [21.2, 20.8, 20.9, 20.1, 19.7, 19.9, 19.4, 19.0, 19.2, 18.8, 18.6, 18.4]},
          {label: "Budget used", value: 73, decimals: 0, unit: "%", trend: [8, 15, 22, 29, 36, 43, 49, 55, 61, 66, 70, 73], note: "This fiscal year"},
          {label: "Open support requests", value: 12, decimals: 0, unit: "", change: {value: -3, unit: "", text: "from last week", good: true}, trend: [18, 17, 19, 16, 15, 17, 14, 15, 13, 14, 15, 12]},
          {label: "Daily report delay", value: 2.5, decimals: 1, unit: "h", change: {value: -0.5, unit: " h", text: "from yesterday", good: true}, trend: [3.4, 3.1, 3.6, 2.9, 3.2, 2.8, 3.0, 2.7, 3.1, 2.6, 3.0, 2.5]},
        ],
      },
      {
        id: "drilling", title: "Drilling performance", note: "Wells compared with their benchmarks. NK is North Kuwait, SEK is South and East Kuwait, WK is West Kuwait, HO is Heavy Oil.", links: ["drilling-v6-1", "drilling-v6-2"],
        rows: [
          [
            { title: "Well performance by asset", note: "Share of wells in each band, 2025–26. The number above each column is the share with room to improve.", chart: { type: "stacked", unit: "%", height: 270, labels: ["NK", "SEK", "WK", "HO", "Gas"], tops: {name: "Room to improve", unit: "%", values: [39, 32, 44, 27, 43]}, series: [
              {name: "Behind the median", color: "3", values: [24, 18, 35, 9, 31]},
              {name: "Ahead of the median", color: "step-2", values: [15, 14, 9, 18, 12]},
              {name: "Ahead of the top quartile", color: "step-4", values: [27, 44, 14, 73, 27]},
              {name: "Ahead of the best in class", color: "1", values: [28, 19, 29, 0, 22]},
              {name: "No benchmark", color: "none", values: [6, 5, 13, 0, 8]},
            ] } },
            { title: "Contractor performance", note: "Share of the wells of each contractor that are ahead of the top quartile", chart: { type: "hbar", unit: "%", height: 300, labels: ["Contractor A", "Contractor B", "Contractor C", "Contractor D", "Contractor E", "Contractor F", "Contractor G", "Contractor H", "Contractor I", "Contractor J", "Contractor K", "Contractor L", "Contractor M"], series: [
              {name: "Wells", values: [96, 91, 72, 69, 63, 60, 57, 49, 45, 41, 37, 34, 29]},
            ] } },
            { title: "Learning curve", note: "Median dry-hole days for 1,000 ft", chart: { type: "line", decimals: 1, unit: "days", height: 270, min: 1.5, max: 5, labels: ["16–17", "17–18", "18–19", "19–20", "20–21", "21–22", "22–23", "23–24", "24–25", "25–26"], series: [
              {name: "NK", values: [3.1, 3.0, 2.9, 2.9, 3.0, 3.2, 2.9, 2.6, 2.7, 2.5]},
              {name: "SEK", values: [2.6, 2.8, 2.7, 2.8, 2.9, 2.8, 2.4, 2.3, 2.2, 2.1]},
              {name: "WK", values: [3.4, 3.0, 3.1, 3.8, 4.6, 4.1, 3.9, 3.2, 3.0, 2.9]},
            ] } },
          ],
          [
            { title: "Twelve years of wells", note: "Share of wells in each band. The number above each column is the wells drilled. 2026–27 is not complete.", grow: 2, chart: { type: "stacked", unit: "%", height: 300, labels: ["15–16", "16–17", "17–18", "18–19", "19–20", "20–21", "21–22", "22–23", "23–24", "24–25", "25–26", "26–27"], tops: {name: "Wells drilled", unit: "", values: [181, 249, 308, 216, 169, 201, 186, 223, 219, 245, 356, 150]}, line: {name: "Ahead of the top quartile, total", values: [16, 33, 34, 28, 29, 29, 38, 50, 58, 56, 72, 78], toDate: 11}, series: [
              {name: "Behind the median", color: "3", values: [39, 31, 28, 33, 42, 49, 38, 24, 21, 20, 16, 10]},
              {name: "Ahead of the median", color: "step-2", values: [7, 12, 22, 13, 12, 11, 13, 18, 16, 17, 7, 8]},
              {name: "Ahead of the top quartile", color: "step-4", values: [5, 20, 22, 14, 12, 14, 21, 34, 39, 34, 46, 43]},
              {name: "Ahead of the best in class", color: "1", values: [11, 13, 12, 14, 17, 15, 17, 16, 19, 22, 26, 35]},
              {name: "No benchmark", color: "none", values: [38, 24, 16, 26, 17, 11, 11, 8, 5, 7, 5, 4]},
            ] } },
            { title: "Drilling time", note: "Share of rig days, 2025–26", chart: { type: "stacked", unit: "%", height: 300, labels: ["Deep drilling", "Development drilling"], tops: {name: "Non-productive", unit: "% NPT", values: [29, 15]}, series: [
              {name: "Productive", values: [71, 85]},
              {name: "Non-productive", color: "3", values: [29, 15]},
            ] } },
          ],
        ],
      },
      {
        id: "rate", title: "Drilling rate improvement", note: "Rig days saved against the standard. A positive value is faster than the standard. The dashed part is this fiscal year to date.",
        rows: [
          [
            { title: "KOC drilling rate improvement", note: "Twelve years", grow: 2, chart: { type: "line", unit: "%", signed: true, decimals: 1, height: 270, labels: ["15–16", "16–17", "17–18", "18–19", "19–20", "20–21", "21–22", "22–23", "23–24", "24–25", "25–26", "26–27"], toDate: 11, series: [
              {name: "KOC", values: [-7, 3, 6, 2, -4, -8, -3, 9, 13, 15, 17, 21.5]},
            ] } },
            { title: "Stuck pipe and mud losses", note: "Rig days lost in a year", chart: { type: "line", unit: "days", height: 270, labels: ["23–24", "24–25", "25–26"], series: [
              {name: "Stuck pipe", values: [290, 371, 236]},
              {name: "Mud losses", values: [498, 602, 365]},
            ] } },
          ],
          [
            { title: "North Kuwait", chart: { type: "line", unit: "%", signed: true, height: 150, min: -25, max: 45, labels: ["15–16", "16–17", "17–18", "18–19", "19–20", "20–21", "21–22", "22–23", "23–24", "24–25", "25–26", "26–27"], toDate: 11, series: [
              {name: "NK", values: [-18, 4, 9, 1, 1, -1, -4, 14, 12, 17, 25, 28]},
            ] } },
            { title: "South and East Kuwait", chart: { type: "line", unit: "%", signed: true, height: 150, min: -25, max: 45, labels: ["15–16", "16–17", "17–18", "18–19", "19–20", "20–21", "21–22", "22–23", "23–24", "24–25", "25–26", "26–27"], toDate: 11, series: [
              {name: "SEK", values: [-10, 2, 5, -2, 0, -8, 2, 15, 17, 22, 24, 18]},
            ] } },
            { title: "West Kuwait", chart: { type: "line", unit: "%", signed: true, height: 150, min: -25, max: 45, labels: ["15–16", "16–17", "17–18", "18–19", "19–20", "20–21", "21–22", "22–23", "23–24", "24–25", "25–26", "26–27"], toDate: 11, series: [
              {name: "WK", values: [-6, 16, 7, 2, -10, -12, -6, 8, 7, 3, 19, 24]},
            ] } },
            { title: "Heavy Oil", chart: { type: "line", unit: "%", signed: true, height: 150, min: -25, max: 45, labels: ["15–16", "16–17", "17–18", "18–19", "19–20", "20–21", "21–22", "22–23", "23–24", "24–25", "25–26", "26–27"], toDate: 11, series: [
              {name: "HO", values: [-9, -4, 2, -15, -24, -14, 8, 4, 15, 9, 13, 30]},
            ] } },
            { title: "Gas", chart: { type: "line", unit: "%", signed: true, height: 150, min: -25, max: 45, labels: ["15–16", "16–17", "17–18", "18–19", "19–20", "20–21", "21–22", "22–23", "23–24", "24–25", "25–26", "26–27"], toDate: 11, series: [
              {name: "Gas", values: [41, 6, 1, 11, -17, -7, -15, 1, 16, -16, -10, 6]},
            ] } },
          ],
        ],
      },
      {
        id: "moves", title: "Rig moves", note: "Development drilling",
        rows: [
          [
            {title: "Moves and average move time", table: {columns: ["Year", "Moves", "Average move, days"], rows: [["2023–24", "318", "4.9"], ["2024–25", "401", "3.9"], ["2025–26", "742", "2.8"]]}},
            { title: "Moves in the contract time", note: "Share of moves in a year", chart: { type: "line", unit: "%", height: 200, min: 40, max: 100, labels: ["23–24", "24–25", "25–26"], series: [
              {name: "In the contract time", values: [66, 74, 82]},
            ] } },
            { title: "Days against the contract time", note: "Rig days saved (+) or lost (−)", chart: { type: "bar", unit: "days", signed: true, values: true, height: 200, labels: ["23–24", "24–25", "25–26"], series: [
              {name: "Rig days", values: [-170, 205, 690], negative: "3"},
            ] } },
          ],
        ],
      },
      {
        id: "workover", title: "Workover rate improvement", note: "The duration of each workover compared with the standard for its asset. A positive value is faster than the standard.", links: ["workover-v6-1"],
        rows: [
          [
            { title: "Rate improvement by asset", note: "Six quarters. The latest quarter is the darkest.", grow: 2, chart: { type: "bar", unit: "%", signed: true, decimals: 1, height: 270, labels: ["NK", "SEK", "WK", "HO", "Gas", "KOC"], series: [
              {name: "Q1 25–26", color: "step-1", values: [-1.2, 6.7, -8.8, 0.9, -7.6, 2.1]},
              {name: "Q2 25–26", color: "step-2", values: [1.8, 9.1, -3.4, 3.2, -2.2, 4.6]},
              {name: "Q3 25–26", color: "step-3", values: [6.4, 12.2, 2.9, 6.4, 3.8, 8.3]},
              {name: "Q4 25–26", color: "step-4", values: [9.9, 14.4, 5.6, 9.2, 5.3, 10.9]},
              {name: "Q1 26–27", color: "step-5", values: [15.1, 18.9, 12.2, 12.6, 6.4, 14.2]},
              {name: "Q2 26–27", color: "step-6", values: [18.7, 21.3, 9.1, 15.8, -6.5, 16.5]},
            ] } },
            { title: "Jobs in the standard duration", note: "This fiscal year", share: {value: 78.3, decimals: 1, unit: "%", text: "of 327 jobs", parts: [{name: "In the standard", value: 256}, {name: "Behind the standard", color: "3", value: 71}]}, chart: { type: "hbar", unit: "%", decimals: 1, height: 84, labels: ["Q1 26–27", "Q2 26–27"], series: [
              {name: "In the standard duration", values: [80.3, 76.0]},
            ] } },
          ],
        ],
      },
      {
        id: "water", title: "Water shut-off", note: "Share of jobs that were successful, for six quarters",
        rows: [
          [
            { title: "NK", note: "212 jobs", chart: { type: "line", unit: "%", height: 200, min: 40, max: 100, labels: ["Q1 25–26", "Q2 25–26", "Q3 25–26", "Q4 25–26", "Q1 26–27", "Q2 26–27"], series: [
              {name: "First attempt", values: [84, 83, 81, 79, 77, 74]},
              {name: "First or second attempt", values: [96, 95, 97, 95, 90, 92]},
            ] } },
            { title: "SEK", note: "616 jobs", chart: { type: "line", unit: "%", height: 200, min: 40, max: 100, labels: ["Q1 25–26", "Q2 25–26", "Q3 25–26", "Q4 25–26", "Q1 26–27", "Q2 26–27"], series: [
              {name: "First attempt", values: [68, 67, 66, 65, 64, 63]},
              {name: "First or second attempt", values: [86, 85, 84, 82, 81, 80]},
            ] } },
            { title: "WK and HO", note: "93 jobs", chart: { type: "line", unit: "%", height: 200, min: 40, max: 100, labels: ["Q1 25–26", "Q2 25–26", "Q3 25–26", "Q4 25–26", "Q1 26–27", "Q2 26–27"], series: [
              {name: "First attempt", values: [74, 77, 73, 75, 72, 71]},
              {name: "First or second attempt", values: [90, 91, 88, 90, 86, 87]},
            ] } },
          ],
        ],
      },
    ],
  },

  /*
   * Dashboards and tools.
   *   short     the name of a category in the link bar of the home page. Use one short word.
   *   id        must be different for each link. Do not change it later: pins use it.
   *   platform  "power-bi", "sharepoint" or "web-app" (selects the icon, and where the link opens: see openIn above)
   *             "html"  an HTML dashboard. Put the file in this folder, and write its name in href.
   *             "app"   a page made from app-template.html. It has the top bar and the sidebar already.
   *   open      optional: "shell" or "tab", for this link only
   *   icon      a name from assets/icons.js. It shows when a user pins the link.
   */
  categories: [
    {
      id: "standards",
      name: "KOC Standards & Procedures",
      short: "Standards",
      icon: "book-open",
      links: [
        { id: "standards-v6-1", icon: "badge-check", label: "Standards", platform: "sharepoint", href: "" },
        { id: "standards-v6-2", icon: "list-checks", label: "Recommended Practices", platform: "sharepoint", href: "" },
        { id: "standards-v6-3", icon: "signpost", label: "Guidelines", platform: "sharepoint", href: "" },
        { id: "standards-v6-4", icon: "book-open", label: "Manuals", platform: "sharepoint", href: "" },
        { id: "standards-v6-5", icon: "shield-check", label: "Well Integrity", platform: "sharepoint", href: "" },
        { id: "standards-v6-6", icon: "clipboard-list", label: "Drilling SOPs (DTRC)", platform: "sharepoint", href: "" },
        { id: "standards-v6-7", icon: "clipboard-check", label: "Workover SOPs (WTRC)", platform: "sharepoint", href: "" },
        { id: "standards-v6-8", icon: "hard-hat", label: "KOC HSSE MS", platform: "sharepoint", href: "" },
        { id: "standards-v6-9", icon: "landmark", label: "MOO Regulations", platform: "sharepoint", href: "" },
      ],
    },
    {
      id: "planning",
      name: "Well Planning and Rig Allocation",
      short: "Planning",
      icon: "calendar-range",
      links: [
        { id: "planning-v6-1", icon: "calendar-range", label: "Well Planning Tool (Operational)", platform: "power-bi", href: "" },
        { id: "planning-v6-2", icon: "wallet", label: "Well Planning Tool (Budgeting)", platform: "power-bi", href: "" },
        { id: "planning-v6-3", icon: "rig", label: "Rig Dashboard - BP Unit", platform: "power-bi", href: "" },
        { id: "planning-v6-4", icon: "flag", label: "Well Readiness Dashboard", platform: "power-bi", href: "" },
      ],
    },
    {
      id: "drilling",
      name: "Drilling Performance",
      short: "Drilling",
      icon: "activity",
      links: [
        { id: "drilling-v6-1", icon: "calendar-days", label: "Monthly Performance Dashboard", platform: "power-bi", href: "" },
        { id: "drilling-v6-2", icon: "chart-line", label: "Yearly Performance Dashboard", platform: "power-bi", href: "" },
        { id: "drilling-v6-3", icon: "cog", label: "Bit Performance Dashboard", platform: "power-bi", href: "" },
        { id: "drilling-v6-4", icon: "gauge", label: "MPD Performance Dashboard", platform: "power-bi", href: "" },
        { id: "drilling-v6-5", icon: "ship", label: "Offshore NPT Dashboard", platform: "power-bi", href: "" },
        { id: "drilling-v6-6", icon: "timer", label: "Rig Standby", platform: "power-bi", href: "" },
      ],
    },
    {
      id: "workover",
      name: "Workover Performance",
      short: "Workover",
      icon: "wrench",
      links: [
        { id: "workover-v6-1", icon: "wrench", label: "Workover Performance Dashboard", platform: "power-bi", href: "" },
        { id: "workover-v6-2", icon: "hourglass", label: "Time to First Workover Dashboard", platform: "power-bi", href: "" },
      ],
    },
    {
      id: "budget",
      name: "Contracts, Budgeting and Costs",
      short: "Contracts",
      icon: "receipt",
      links: [
        { id: "budget-v6-5", icon: "handshake", label: "D&WO Contracts Dashboard", platform: "power-bi", href: "" },
        { id: "budget-v6-1", icon: "coins", label: "Drilling Financial Efficiency Dashboard", platform: "power-bi", href: "" },
        { id: "budget-v6-2", icon: "receipt", label: "Well Cost Tracking Tool", platform: "power-bi", href: "" },
        { id: "budget-v6-3", icon: "chart-scatter", label: "EDM Depth vs Cost", platform: "power-bi", href: "" },
        { id: "budget-v6-4", icon: "banknote", label: "Opex Dashboard", platform: "web-app", href: "" },
      ],
    },
    {
      id: "operational",
      name: "Operational Support",
      short: "Support",
      icon: "truck",
      links: [
        { id: "operational-v6-1", icon: "droplets", label: "Water Well Unit Dashboard", platform: "power-bi", href: "" },
        { id: "operational-v6-2", icon: "cable", label: "Well Intervention Unit Dashboard", platform: "power-bi", href: "" },
        { id: "operational-v6-3", icon: "heart-pulse", label: "WIMS Dashboard", platform: "power-bi", href: "" },
      ],
    },
    {
      id: "dwos",
      name: "DWOS Platform",
      short: "DWOS",
      icon: "ship",
      links: [
        { id: "dwos-overview", icon: "ship", label: "Offshore Logistics overview", platform: "web-app", open: "shell", href: "https://dwos-logistics-overview.vercel.app/unit-4/overview/b" },
      ],
    },
    {
      id: "examples",
      name: "Example",
      short: "Example",
      icon: "layout-dashboard",
      links: [
        { id: "example", icon: "gauge", label: "Example dashboard (sample data)", platform: "app", href: "app-template.html" },
      ],
    },
    {
      id: "knowledge",
      name: "Knowledge Management",
      short: "Knowledge",
      icon: "library",
      links: [
        { id: "knowledge-v6-1", icon: "library", label: "Knowledge Management System", platform: "web-app", href: "" },
        { id: "knowledge-v6-2", icon: "lightbulb", label: "Lessons Learned Library", platform: "power-bi", href: "" },
        { id: "knowledge-v6-3", icon: "database", label: "EDM Data Capture Report", platform: "power-bi", href: "" },
        { id: "knowledge-v6-4", icon: "search-check", label: "Drilling Data Quality", platform: "power-bi", href: "" },
        { id: "knowledge-v6-5", icon: "compass", label: "Survey Data Management", platform: "power-bi", href: "" },
      ],
    },
    {
      id: "tools",
      name: "Engineering Tools",
      short: "Tools",
      icon: "calculator",
      links: [
        { id: "tools-v6-1", icon: "calculator", label: "DETKit", platform: "web-app", href: "" },
        { id: "tools-v6-2", icon: "radio-tower", label: "RigCon ES", platform: "web-app", href: "" },
        { id: "tools-v6-3", icon: "award", label: "Well Quality Index", platform: "web-app", href: "" },
      ],
    },
  ],
};
