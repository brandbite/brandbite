// -----------------------------------------------------------------------------
// @file: lib/support/guides/creative.ts
// @purpose: Support guides for the creative (designer) dashboard
//           (/creative/**). Written from the page code (Nov 2026). Keep in
//           sync with CREATIVE_NAV and the pages they describe — when a
//           creative page changes, update its guide in the same PR.
//
//           Rules described here are enforced server-side
//           (lib/tickets/creative-transitions.ts, computeCreativePayout in
//           lib/token-engine.ts) — keep the guide and those in step.
// -----------------------------------------------------------------------------

import type { SupportGuide } from "../types";

export const CREATIVE_GUIDES: SupportGuide[] = [
  // ---------------------------------------------------------------------------
  // Getting started
  // ---------------------------------------------------------------------------
  {
    slug: "getting-around",
    title: "Getting around your dashboard",
    summary: "What the sidebar and top bar are for, and where to find help.",
    category: "Getting started",
    routes: ["/creative/support"],
    keywords: [
      "navigation",
      "sidebar",
      "menu",
      "start",
      "help",
      "search",
      "top bar",
      "account menu",
      "sign out",
      "theme",
    ],
    related: ["how-work-works", "getting-assigned"],
    sections: [
      {
        heading: "The sidebar",
        blocks: [
          {
            type: "p",
            text: "Everything in your dashboard is reached from the sidebar on the left. It is grouped into three sections:",
          },
          {
            type: "list",
            items: [
              {
                term: "Workspace",
                text: "your day-to-day work: **Home**, the **Board** with the requests assigned to you, **Moodboards**, and your **Portfolio** of completed requests.",
              },
              {
                term: "Tools",
                text: "**All tools** lists every tool you can use. **Color Studio** is here too; it opens our public color tools, and **Go to dashboard** at the top of the page brings you back.",
              },
              {
                term: "Earnings",
                text: "your **Balance** of earned tokens, **Withdrawals** for requesting payouts, and **Stats** with your workload, payout rate and tier progress.",
              },
            ],
          },
          {
            type: "p",
            text: "**Settings** and **Support** are pinned to the bottom of the sidebar. Your **Profile** is in the account menu under them, and the **FAQ** is reached from **Support**. The search in the top bar finds them too.",
          },
          {
            type: "tip",
            text: "On a small screen the sidebar is tucked away behind the menu button at the top. On desktop you can shrink it to icons with the collapse button at the bottom.",
          },
        ],
      },
      {
        heading: "The top bar",
        blocks: [
          {
            type: "list",
            items: [
              {
                term: "Search workspace",
                text: "jumps to any page in your dashboard, and finds your requests by title or code (for example **WEB-12**). Click it, or press **Ctrl K** (**⌘K** on a Mac). Requests show once you start typing.",
              },
              {
                term: "Help",
                text: "opens the Support guide for the page you are on, or this Support home if the page has no guide yet.",
              },
              {
                term: "Bell",
                text: "your notifications. The number shows how many are unread.",
              },
              {
                term: "Account menu",
                text: "click your avatar for **Profile**, **Settings**, **Theme** (light, dark or system) and **Sign out**. The same menu is at the bottom of the sidebar.",
              },
            ],
          },
        ],
      },
      {
        heading: "Still stuck?",
        blocks: [
          {
            type: "p",
            text: "On the Support page you can search these guides or browse them by topic. If that doesn't help, use the **feedback** button in the bottom-right corner of any page and pick **I'm not sure how this works**. Our team reads every message and the page you were on is attached automatically.",
          },
        ],
      },
    ],
  },
  {
    slug: "how-work-works",
    title: "How a request works",
    summary:
      "From assignment to approval: the four statuses, who moves a request, and when you're paid.",
    category: "Getting started",
    routes: [],
    keywords: ["status", "workflow", "lifecycle", "ticket", "backlog", "approval", "done"],
    related: ["deliver-work", "handle-feedback", "earnings"],
    sections: [
      {
        heading: "The four statuses",
        blocks: [
          {
            type: "list",
            items: [
              {
                term: "Backlog",
                text: "the request has been assigned to you and is waiting to be started.",
              },
              {
                term: "In progress",
                text: "you're working on it. You move it here when you start.",
              },
              {
                term: "In review",
                text: "you've sent a version and the customer is checking it.",
              },
              {
                term: "Done",
                text: "the customer approved it. Only the customer (or our team) can mark a request Done, and Done is final.",
              },
            ],
          },
        ],
      },
      {
        heading: "A typical request",
        blocks: [
          {
            type: "steps",
            items: [
              "A request is assigned to you and appears in **Backlog**. You get a **New request assigned** notification.",
              "Read the brief, then drag it to **In progress**, or click **Start work** on the request page. Your timer starts too; stop it if you're not working on it yet.",
              "When a version is ready, send it with **Upload work** on the Board or **Send for review** on the request page. The request moves to **In review**.",
              "The customer either asks for changes, which sends the request back to **In progress** with their feedback, or approves it.",
              "When they approve, the request moves to **Done** and your payout is added to your balance straight away.",
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "getting-assigned",
    title: "How requests are assigned to you",
    summary: "Skills, pausing, your open-request cap, and how auto-assign picks a creative.",
    category: "Getting started",
    routes: [],
    keywords: [
      "assignment",
      "auto-assign",
      "skills",
      "pause",
      "availability",
      "capacity",
      "cap",
      "workload",
      "no requests",
    ],
    related: ["settings", "profile"],
    sections: [
      {
        heading: "How auto-assign chooses",
        blocks: [
          {
            type: "p",
            text: "When a customer creates a request, it can be assigned automatically. A creative is only considered if they:",
          },
          {
            type: "list",
            items: [
              "have the request's service ticked under **Settings → Skills & expertise**,",
              "are not paused, and",
              "have fewer open requests (Backlog, In progress and In review) than their **Concurrent task cap**, if they set one.",
            ],
          },
          {
            type: "p",
            text: "Among those, the creative with the lightest current workload gets the request. Ties go to the creative with the better customer ratings. If nobody qualifies, our team assigns the request by hand.",
          },
          {
            type: "p",
            text: "There's no accept or decline step: assigned requests appear on your Board in **Backlog**.",
          },
        ],
      },
      {
        heading: "Getting more of the right requests",
        blocks: [
          {
            type: "list",
            items: [
              "Tick every service you can do well in **Settings → Skills & expertise**. With no skills ticked, you won't be matched to requests.",
              "Set a **Concurrent task cap** in **Profile → Workload** if you want to limit how many open requests you hold at once.",
            ],
          },
        ],
      },
      {
        heading: "Taking a break",
        blocks: [
          {
            type: "p",
            text: "In **Settings → Availability**, choose **1 hour**, **7 days** or **Until I resume** and click **Pause working**. While paused you won't get new requests. Requests you already have stay with you.",
          },
          {
            type: "p",
            text: "Timed pauses end on their own. To come back early, click **Continue working** in Settings or on the banner at the top of Home and the Board.",
          },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Work
  // ---------------------------------------------------------------------------
  {
    slug: "overview",
    title: "Home",
    summary:
      "Where you land after signing in: what to do next, your payout tier progress and your recent work.",
    category: "Work",
    routes: ["/creative"],
    keywords: ["dashboard", "overview", "summary", "deadlines", "next moves", "payout tier"],
    related: ["board", "earnings", "stats"],
    sections: [
      {
        heading: "What's on the page",
        blocks: [
          {
            type: "list",
            items: [
              {
                term: "The banner",
                text: "a greeting for the time of day with three shortcuts: your active requests (opens the **Board**), your token balance (opens **Balance**) and your payout rate (opens **Stats**).",
              },
              {
                term: "Open board and Upload a delivery",
                text: "**Open board** goes to the Board. **Upload a delivery** opens the request at the top of your next moves that you are working on; it only shows when there is one.",
              },
              {
                term: "The four cards under the banner",
                text: "shortcuts to **Moodboards**, **Color Studio**, your **Portfolio** and **All tools**.",
              },
              {
                term: "Your next moves",
                text: "your open requests in the order to act on them. See below.",
              },
              {
                term: "Your next payout tier",
                text: "how many approved requests you have toward the next tier, how many are left, and the rate you move to. **View tiers** opens Settings.",
              },
              {
                term: "Latest withdrawal",
                text: "your most recent payout request and its status. **View withdrawals** opens Withdrawals.",
              },
              {
                term: "Your reminders",
                text: "notes you leave for yourself for a day and time, on their own or about a request. See below.",
              },
              {
                term: "Pick up where you left off",
                text: "the three things you touched last: open requests and moodboards.",
              },
            ],
          },
          {
            type: "tip",
            text: "If you haven't picked any skills yet, the page starts with a **Welcome to brandbite!** checklist. Select your skills first so requests can be assigned to you.",
          },
        ],
      },
      {
        heading: "Your reminders",
        blocks: [
          {
            type: "p",
            text: "Notes you leave for yourself. Type what to remember, choose a **Day** (**Today**, **Tomorrow**, **In 3 days**, **Next week** or **Pick a day**) and click **Add**. Only you see your reminders.",
          },
          {
            type: "list",
            items: [
              {
                term: "Time (optional)",
                text: "give the reminder a time of day. Without one it is for the whole day.",
              },
              {
                term: "Tell me",
                text: "when you are notified. With a time: **At that time**, or **1 hour**, **2 hours**, **6 hours** or **1 day before**. Without a time: **That morning** (around nine) or **1 day before**.",
              },
              {
                term: "About a request (optional)",
                text: "link the reminder to one of your open requests. Its code and title show under the reminder and open the request. You can also add one from the request itself with **Remind me** at the top of its page.",
              },
              {
                term: "When it is due",
                text: "a reminder is listed right away with its day and time. From that moment on it counts as due: it turns orange, and red once it has passed. The number next to the title counts the due ones.",
              },
              {
                term: "Done",
                text: "click the circle in front of a reminder when you have dealt with it. **Undo** brings it back for a few seconds.",
              },
              {
                term: "Snooze",
                text: "moves the reminder an hour on, to tomorrow, three days on or next week. A reminder with a time keeps its time on the new day, and you are notified again.",
              },
              {
                term: "Delete",
                text: "the **×** removes a reminder you no longer need.",
              },
            ],
          },
          {
            type: "tip",
            text: "You get one notification and one email per reminder. With brandbite open the notification shows at once; the email, and the notification when brandbite is closed, can be up to half an hour late. A reminder that is already due as you write it is not announced. You can switch either off under **Settings → Notifications → Your reminders**.",
          },
        ],
      },
      {
        heading: "Your next moves",
        blocks: [
          {
            type: "p",
            text: "Up to five requests show, each with its code, how long until it is due, and a button that opens it. The number next to the title counts all your open requests.",
          },
          {
            type: "list",
            items: [
              {
                term: "Revision requested",
                text: "the customer asked for changes on your latest delivery. These come first.",
              },
              {
                term: "In progress",
                text: "requests you are working on, soonest due date first.",
              },
              {
                term: "New assignment",
                text: "requests in Backlog that you haven't started. **View brief** opens the request.",
              },
              {
                term: "With the customer",
                text: "requests In review, waiting for the customer's answer.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "stats",
    title: "Stats",
    summary: "Your balance, workload, payout rate and tier progress in numbers.",
    category: "Earnings",
    routes: ["/creative/stats"],
    keywords: ["numbers", "load score", "workflow", "priority", "payout rate", "streak"],
    related: ["overview", "earnings"],
    sections: [
      {
        heading: "What's on the page",
        blocks: [
          {
            type: "list",
            items: [
              {
                term: "Token balance",
                text: "the tokens you've earned and your last activity. **View balance** opens Balance.",
              },
              {
                term: "Active requests",
                text: "how many requests are in Backlog, In progress and In review. **Open board** goes to the Board.",
              },
              {
                term: "Available to request",
                text: "tokens you can withdraw now, with what's held and requested. **Request payout** opens Withdrawals.",
              },
              {
                term: "Current payout rate",
                text: "your current payout percentage, your tier, and how close you are to the next one. **View tiers** opens Settings.",
              },
              {
                term: "Workflow and Priority breakdown",
                text: "all your requests by status and by priority.",
              },
              {
                term: "Load score",
                text: "how heavy your open requests are, weighted by priority and token cost.",
              },
              {
                term: "Recent withdrawals",
                text: "your last three payout requests and their status.",
              },
            ],
          },
          {
            type: "p",
            feature: "creativeProgress",
            text: "**First-pass streak** counts how many of your latest completed requests in a row were approved without the customer asking for changes. It starts again when a request needs a revision. The **Current payout rate** card also shows how many requests are left to the next tier.",
          },
        ],
      },
    ],
  },
  {
    slug: "board",
    title: "Using the Board",
    summary:
      "Your assigned requests by status: moving them, searching, filtering and selecting several at once.",
    category: "Work",
    routes: ["/creative/board"],
    keywords: [
      "kanban",
      "columns",
      "drag",
      "drop",
      "search",
      "filter",
      "select",
      "bulk",
      "shortcut",
    ],
    related: ["deliver-work", "handle-feedback", "ticket-details"],
    sections: [
      {
        heading: "The columns",
        blocks: [
          {
            type: "p",
            text: "Your requests are shown in **Backlog**, **In progress**, **In review** and **Done**. Each card shows the request code, the priority, the title, the customer, a short description, the version number, the payout and the due date.",
          },
          { type: "figure", caption: "Your Board with its four columns" },
          {
            type: "p",
            text: "Cards with a **Changes requested** badge show a snippet of the customer's feedback. Use the **Changes requested** toggle in the toolbar to show only those.",
          },
        ],
      },
      {
        heading: "Moving requests",
        blocks: [
          {
            type: "list",
            items: [
              "**Backlog → In progress** to start a request.",
              "**In progress → In review** opens **Upload work** so you can send a version. The request only moves once you send it.",
              "**In review → In progress** to pull a version back if you need to change something before the customer reviews it.",
            ],
          },
          {
            type: "p",
            text: "Any other move shows **This move is not allowed** with the reason. Done requests can't be moved: the customer controls Done.",
          },
          {
            type: "warning",
            text: "Each customer's plan limits how many of their requests can be **In progress** at once. If you see **This company has reached its limit for active requests in progress**, finish or send another of that customer's requests first.",
          },
        ],
      },
      {
        heading: "Finding requests",
        blocks: [
          {
            type: "list",
            items: [
              {
                term: "Search board",
                text: "filters by request code, title, description, customer, project or service. Press **/** to jump to it.",
              },
              {
                term: "All projects",
                text: "pick a project in this dropdown to show only its requests.",
              },
              {
                term: "Kanban / Table",
                text: "switches to **My requests**, a sortable list of all your requests.",
              },
            ],
          },
        ],
      },
      {
        heading: "Selecting several requests",
        blocks: [
          {
            type: "p",
            text: "Click **Select**, then click cards (or **Select all** in a column). Depending on what you picked, the bar at the bottom lets you **Start working** on them or **Move to Backlog**. Press **Esc** or **Cancel** to stop selecting.",
          },
        ],
      },
      {
        heading: "The request window",
        blocks: [
          {
            type: "p",
            text: "Click a card or **Open request** to open it. The tabs show the **Current version**, the **Brief & files**, all **Versions** with the customer's feedback, and **Comments**. The request's details and dates are on the side. **Upload work** (In progress) and **Pull back to In progress** (In review) are at the bottom.",
          },
          {
            type: "tip",
            text: "Under **Brief & files**, the request window shows the customer's **Brand guide** in short: their colors (click one to copy its hex code), fonts and tone words, with **Download all (.zip)** for their brand files. **Open full brand guide** takes you to the whole guide on the full request page. Time tracking is on the full page too. Use the **expand** icon (top right of the request window) to open it. On the full page, the **shrink** icon takes you back to the board with the window open, and **×** closes it.",
          },
        ],
      },
    ],
  },
  {
    slug: "deliver-work",
    title: "Sending work for review",
    summary:
      "Upload your files and send a version to the customer, from the Board or the request page.",
    category: "Work",
    routes: [],
    keywords: ["upload", "deliver", "submit", "version", "revision", "files", "review", "send"],
    related: ["handle-feedback", "board"],
    sections: [
      {
        heading: "From the Board",
        blocks: [
          {
            type: "steps",
            items: [
              "Open a request that's **In progress** and click **Upload work**, or drag its card to **In review**.",
              "Drag your files onto the box, or click **Browse files**.",
              "Click **Upload & send for review**. Keep the window open until the upload finishes.",
            ],
          },
        ],
      },
      {
        heading: "From the request page",
        blocks: [
          {
            type: "steps",
            items: [
              "Open a request that's **In progress**. **Upload new version** is on the **Delivery & feedback** tab.",
              "Add at least one file by dragging it onto the box or clicking **Browse files**.",
              "Click **Send for review**.",
            ],
          },
          { type: "figure", caption: "Sending a new version from the request page" },
          {
            type: "p",
            text: "Either way, the request moves to **In review** and a new version is added. Your customer is notified one minute later. For that minute you can click **Undo** on the message that appears: the version is withdrawn as if you never sent it, it isn't counted, its files are removed and the customer isn't told. After a minute **Undo** goes away and the customer is notified.",
          },
        ],
      },
      {
        heading: "Files",
        blocks: [
          {
            type: "list",
            items: [
              "Up to **10 files** per version, **4 MB each**.",
              "Images (PNG, JPG, WebP and other image types) and PDFs.",
            ],
          },
          {
            type: "p",
            text: "Files that are too large or aren't an image or PDF are refused as you add them, with a note saying why.",
          },
          {
            type: "p",
            text: "If our team has turned on notes for you, you can also add a **Note to your customer** explaining what changed.",
          },
        ],
      },
      {
        heading: "Source files",
        blocks: [
          {
            type: "p",
            text: "Deliver layered and print-ready files (PSD, AI, INDD, video projects and more) under **Source files** on the **Delivery & feedback** tab, with **Upload source files** or by dropping them in. You can do it while the request is In progress, In review or Done.",
          },
          {
            type: "list",
            items: [
              {
                term: "Customer's Google Drive connected",
                text: "files go straight into their Drive, with no size limit.",
              },
              {
                term: "Customer's Dropbox connected",
                text: "files up to 150 MB go straight into their Dropbox; bigger ones are stored on brandbite.",
              },
              {
                term: "Neither connected",
                text: "files are stored on brandbite, up to 5 GB each, and deleted 90 days after the request is done.",
              },
              "You can remove a file you uploaded until the request is done.",
            ],
          },
        ],
      },
      {
        heading: "Changed your mind?",
        blocks: [
          {
            type: "p",
            text: "While the request is **In review**, click **Pull back to In progress** on the request page or in the Board's request window, or drag it back on the Board. You can then send a new version. If you pull it back within a minute of sending, it counts as an undo: the version is withdrawn and the customer isn't notified. After that, the version stays in the history and the customer is told the request moved back.",
          },
        ],
      },
    ],
  },
  {
    slug: "handle-feedback",
    title: "Handling customer feedback",
    summary: "Read change requests, work through pin notes and mark them resolved.",
    category: "Work",
    routes: [],
    keywords: [
      "feedback",
      "changes requested",
      "pins",
      "notes",
      "annotations",
      "resolve",
      "revision",
    ],
    related: ["deliver-work", "how-work-works"],
    sections: [
      {
        heading: "When changes are requested",
        blocks: [
          {
            type: "p",
            text: "When the customer asks for changes, the request goes back to **In progress** and its card shows **Changes requested** with their feedback. The full feedback is shown with the version when you open the request.",
          },
          {
            type: "p",
            text: "If they left pin notes on your images, you get a **Customer feedback received** notification.",
          },
        ],
      },
      {
        heading: "Resolving pin notes",
        blocks: [
          {
            type: "steps",
            items: [
              "Open the request and click an image in the version with notes.",
              "Each numbered pin marks a spot the customer wants changed. Its note is listed on the right under **Creative review**.",
              "When you've handled one, click **Mark as resolved**. The customer is notified.",
              "When you're ready, send your next version with **Upload work** on the Board or **Send for review** on the request page.",
            ],
          },
          { type: "figure", caption: "Pin notes on a delivered design" },
          {
            type: "p",
            text: "Pins can be resolved while the request is **In progress**. Resolving can't be undone, and you don't have to resolve every pin before sending a new version.",
          },
        ],
      },
      {
        heading: "Showing a design on a device",
        blocks: [
          {
            type: "p",
            text: "To present your work on a device instead of as a flat image: Open the image and click **Show on a device** at the top. It opens in Mockup Studio on a phone, a tablet or a laptop, chosen by the image's shape; there you can turn the device, change the background and download a picture or a video. **Back to the request** returns you. It works for images, not for PDFs.",
          },
        ],
      },
    ],
  },
  {
    slug: "ticket-details",
    title: "The request page",
    summary: "Delivery, brief, brand guide, time tracking and comments for one request.",
    category: "Work",
    routes: ["/creative/tickets/[ticketId]"],
    keywords: ["brief", "brand guide", "time tracking", "timer", "comments", "compare", "versions"],
    related: ["deliver-work", "handle-feedback"],
    sections: [
      {
        heading: "What's on the page",
        blocks: [
          {
            type: "list",
            items: [
              {
                term: "Delivery & feedback",
                text: "every version you've sent, newest first, with the customer's feedback and pin notes. With two or more versions, **Compare versions** shows them side by side.",
              },
              {
                term: "Brief & files",
                text: "what the customer asked for, their reference files and their **Brand guide**, in four tabs: **About the brand**, **Brand language**, **Visual identity** (colors, fonts and imagery; click a color to copy its hex code) and **Brand files**. On **Brand files**, **Download** saves one file, and **Download all (.zip)** saves them together. **Copy for AI** copies the whole guide as text you can paste into an AI assistant, and **Download JSON** saves it as a file.",
              },
              { term: "Time tracking", text: "your time entries for this request." },
              { term: "Comments", text: "your conversation with the customer." },
              {
                term: "Activity",
                text: "what happened on this request and when, newest first. Older requests may show only part of their history.",
              },
              {
                term: "Request summary",
                text: "the project, service, payout, people and dates, always on the side.",
              },
            ],
          },
        ],
      },
      {
        heading: "Moving the request",
        blocks: [
          {
            type: "list",
            items: [
              {
                term: "Start work",
                text: "at the top of the page while the request is in Backlog. It moves the request to **In progress** and starts your timer.",
              },
              {
                term: "Upload new version",
                text: "on the **Delivery & feedback** tab while the request is In progress. **Send for review** needs at least one file (up to 10).",
              },
              {
                term: "Pull back to In progress",
                text: "at the top of the page while the request is In review.",
              },
            ],
          },
        ],
      },
      {
        heading: "Time tracking",
        blocks: [
          {
            type: "list",
            items: [
              "Your timer starts on its own when you move a request to **In progress** (**Start work**, dragging it on the Board, or pulling a version back), and stops when you send a version for review or the request leaves In progress.",
              "Starting several requests at once doesn't start a timer; start it on the one you're working on.",
              "When the customer asks for changes, the timer doesn't start by itself. Press **Start timer** when you begin.",
              "**Start timer** and **Stop timer** are at the top of the page, with your logged time and the estimate. Stop it whenever you take a break.",
              "Only one timer runs at a time. Starting one on another request stops this one.",
              "On the **Time tracking** tab, **Delete** removes an entry after you confirm. This can't be undone.",
            ],
          },
        ],
      },
      {
        heading: "Music while you work",
        blocks: [
          {
            type: "p",
            feature: "focusPlaylist",
            text: "While a request is **In progress**, a soundtrack card under the timer suggests a playlist that fits the request's mood. The mood is guessed from the title, the brief and the service; pick another from the mood menu on the card. **Play** opens the Spotify player in place: press play inside it to start the music. **Open in Spotify** opens the playlist in Spotify instead. **Try another** appears when the mood has more than one playlist.",
          },
          {
            type: "p",
            feature: "brandSoundtrack",
            text: "While a request is **In progress** and the customer has picked a playlist for their brand, the soundtrack card under the timer shows it as **The brand's soundtrack**, marked **Picked by the customer**. **Play** opens the Spotify player in place; press play inside it.",
          },
          {
            type: "p",
            feature: "focusPlaylist",
            text: "**Don't suggest music**, at the bottom of the mood menu, turns the suggestions off for you on every request. Turn them back on in **Settings → Notifications → Music while you work**. A playlist the customer picked for their brand still shows.",
          },
          {
            type: "p",
            feature: "focusPlaylist",
            text: "The card is also in the Board's request window. **×** hides it for that request until you close the browser tab.",
          },
        ],
      },
      {
        heading: "Comments",
        blocks: [
          {
            type: "p",
            text: "Use the **Comments** tab to talk to the customer and the brandbite team (up to 2000 characters). Comments can't be edited or deleted.",
          },
        ],
      },
    ],
  },
  {
    slug: "tickets-table",
    title: "The requests table",
    summary: "A sortable list of all your requests with status and project filters and search.",
    category: "Work",
    routes: ["/creative/tickets"],
    keywords: ["table", "list", "my jobs", "my tickets", "sort", "filter", "search"],
    related: ["board", "ticket-details"],
    sections: [
      {
        heading: "Using the table",
        blocks: [
          {
            type: "p",
            text: "Switch to **Table** on the Board to open **My requests**. The cards at the top count your requests per status: click one to filter by it.",
          },
          {
            type: "list",
            items: [
              "Search by request, project or customer, and filter by **Project**.",
              "Sort by Status, Priority or Due. Due dates are red when overdue and amber within three days.",
              "Click a row or **Open request** to open the request page.",
            ],
          },
          {
            type: "p",
            text: "The status dropdown offers only the moves you can make from the request's current status, including moving a request from In progress back to Backlog. To send a version for review, open the request so your files go with it.",
          },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Earnings
  // ---------------------------------------------------------------------------
  {
    slug: "earnings",
    title: "How you're paid",
    summary: "When payouts happen, how they're calculated, and how payout tiers raise your rate.",
    category: "Earnings",
    routes: [],
    keywords: ["payout", "earnings", "rate", "percentage", "tier", "base rate", "tokens", "money"],
    related: ["balance", "withdrawals", "settings"],
    sections: [
      {
        heading: "When you're paid",
        blocks: [
          {
            type: "p",
            text: "Your payout is added to your balance **as soon as the customer approves** the request and it moves to Done. You're paid once per request.",
          },
        ],
      },
      {
        heading: "How much",
        blocks: [
          {
            type: "p",
            text: "Your payout is a percentage of what the customer paid for the request: the request's token cost, times its quantity, times your **payout rate**. Sometimes our team sets a fixed payout for a particular request instead.",
          },
          {
            type: "p",
            text: "Everyone starts on the **Base rate** of 60%.",
          },
          {
            type: "p",
            text: "The payout shown on your Board cards and request pages is calculated this way at your current rate. If your rate changes before the request is approved, the amount you're paid changes with it.",
          },
        ],
      },
      {
        heading: "Payout tiers",
        blocks: [
          {
            type: "p",
            text: "Completing more requests unlocks higher rates. Each tier needs a number of completed requests within a time window, for example 10 requests in 30 days. The highest tier you qualify for is used.",
          },
          {
            type: "p",
            text: "See your rate and progress in **Settings → Payout tiers** on the **Your next payout tier** card on Home, and on **Stats**.",
          },
        ],
      },
    ],
  },
  {
    slug: "balance",
    title: "Your balance",
    summary: "Your earned tokens, the token history, and exporting it.",
    category: "Earnings",
    routes: ["/creative/balance"],
    keywords: ["balance", "ledger", "history", "credits", "debits", "export", "csv"],
    related: ["earnings", "withdrawals"],
    sections: [
      {
        heading: "The cards",
        blocks: [
          {
            type: "list",
            items: [
              {
                term: "Token balance",
                text: "everything you've earned minus what's been paid out to you.",
              },
              { term: "Total credits", text: "tokens you've earned." },
              { term: "Total debits", text: "tokens paid out through withdrawals." },
            ],
          },
          {
            type: "p",
            text: "Tokens in withdrawal requests that haven't been paid yet are still included in **Token balance**. **Available to request** on the Withdrawals page shows how much you can request right now.",
          },
        ],
      },
      {
        heading: "Recent token activity",
        blocks: [
          {
            type: "p",
            text: "The table shows your 50 most recent movements with their date, amount, reason, notes and balance afterwards. Use **All / Credits / Debits** or **Search activity** to narrow it. The reasons you'll see:",
          },
          {
            type: "list",
            items: [
              { term: "Request payment", text: "your payout for an approved request." },
              { term: "Withdrawal paid", text: "a withdrawal was paid out to you." },
            ],
          },
          {
            type: "p",
            text: "**Export CSV** downloads your full history that matches the type and search you've set, not only the 50 movements on screen.",
          },
        ],
      },
    ],
  },
  {
    slug: "withdrawals",
    title: "Withdrawing your earnings",
    summary: "Request a payout, what each status means, and cancelling a request.",
    category: "Earnings",
    routes: ["/creative/withdrawals"],
    keywords: [
      "withdraw",
      "payout",
      "request",
      "cash out",
      "pending",
      "approved",
      "paid",
      "rejected",
      "minimum",
    ],
    related: ["balance", "earnings"],
    sections: [
      {
        heading: "Requesting a withdrawal",
        blocks: [
          {
            type: "steps",
            items: [
              "Under **Request a withdrawal**, enter a whole number of tokens.",
              "Click **Submit withdrawal request**. It appears in your history as **Pending** and our team is notified.",
            ],
          },
          { type: "figure", caption: "The withdrawal form" },
          {
            type: "list",
            items: [
              "There's a **minimum** amount, shown above the field (20 tokens unless our team has changed it).",
              "You can request up to **Available to request**: your balance, minus anything already held by Pending or Approved requests.",
            ],
          },
        ],
      },
      {
        heading: "Statuses",
        blocks: [
          {
            type: "list",
            items: [
              {
                term: "Pending",
                text: "waiting for our team. The tokens are held for this request.",
              },
              {
                term: "Approved",
                text: "approved and waiting to be paid. The tokens are still held.",
              },
              {
                term: "Paid",
                text: "paid out. The tokens are now taken from your balance (**Withdrawal paid**).",
              },
              { term: "Rejected", text: "not approved. The held tokens are released." },
            ],
          },
          {
            type: "p",
            text: "You get a notification (and an email) when a request is approved, rejected or paid. You can turn these off under **Withdrawal updates** in **Settings → Notifications** or your Profile. For questions about a payout, use the feedback button.",
          },
        ],
      },
      {
        heading: "Cancelling",
        blocks: [
          {
            type: "warning",
            text: "**Cancel** appears on Pending requests only. It acts immediately, with no confirmation, and the request is removed from your history.",
          },
        ],
      },
    ],
  },
  {
    slug: "tools",
    title: "Tools",
    summary: "Every tool you can use in brandbite on one page, and which ones are in your sidebar.",
    category: "Work",
    routes: ["/creative/tools"],
    keywords: [
      "all tools",
      "toolbox",
      "hub",
      "apps",
      "soon",
      "coming soon",
      "search",
      "find a tool",
      "favorites",
      "star",
      "recently opened",
    ],
    related: ["moodboards"],
    sections: [
      {
        heading: "Finding a tool",
        blocks: [
          {
            type: "p",
            text: "**All tools**, under **Tools** in the sidebar, shows every tool you can use as a card with its picture, nine to a page. Click a card to open the tool.",
          },
          {
            type: "list",
            items: [
              {
                term: "Search",
                text: "type part of a tool's name or what it does to narrow the list. Press **/** to jump to the search box.",
              },
              {
                term: "Category buttons",
                text: "show one group at a time, with how many tools it holds. **All tools** brings every group back.",
              },
              {
                term: "Favorites",
                text: "press the star on a card to keep a tool as a favorite, and **My favorites** to see only those. Favorites are kept on your account, so they are the same on every device.",
              },
              {
                term: "Recently opened",
                text: "the last tools you opened from this page, for a quick way back. This list is kept in the browser you are using.",
              },
              {
                term: "Sorting and view",
                text: "choose **Recommended**, **Name, A to Z** or **Recently opened**, and switch between cards and a compact list.",
              },
            ],
          },
          {
            type: "tip",
            text: "**Color Studio** also sits in the sidebar under **All tools**.",
          },
        ],
      },
      {
        heading: "What the labels mean",
        blocks: [
          {
            type: "list",
            items: [
              {
                term: "Soon",
                text: "the tool is being built. Its card has no **Open tool** link yet.",
              },
            ],
          },
        ],
      },
      {
        heading: "Tools that open outside the dashboard",
        blocks: [
          {
            type: "p",
            text: "**Color Studio**, **Gradient generator**, **Mockup Studio**, **Social resizer**, **Image converter**, **Post and ad preview**, **Type scale** and **Size guide** open on our public site, so the sidebar is not there. Use your browser's back button to return to the dashboard.",
          },
        ],
      },
    ],
  },
  {
    slug: "moodboards",
    title: "Moodboards",
    summary:
      "Collect references and develop ideas on a canvas, see the boards customers attach to your requests, and share yours when you're ready.",
    category: "Work",
    routes: ["/creative/moodboards"],
    keywords: [
      "canvas",
      "references",
      "inspiration",
      "ideas",
      "share",
      "sticky note",
      "arrow",
      "screenshot",
      "drag and drop",
      "align",
      "section",
      "download",
      "pdf",
    ],
    related: ["ticket-details"],
    sections: [
      {
        heading: "Your moodboards",
        blocks: [
          {
            type: "p",
            text: "Click **+ New Moodboard**, or **+ New moodboard for this request** on a request page. Drag items out of the toolbar at the bottom of the canvas, or click one and then click the canvas. Notes, shapes and text are ready to type on straight away.",
          },
          {
            type: "p",
            text: "Select an item and drag a dot on its edge onto another item to connect them with an arrow. Scroll or pinch to move around. On a phone, drag with one finger.",
          },
          {
            type: "p",
            text: "You can also drag images and files from your computer onto the board, or paste a screenshot with **Ctrl/⌘ + V**. Images become pictures and everything else becomes a file, up to 10 at a time and 4 MB each. While you move or resize something, it lines up with the edges and centres of nearby items and an orange guide shows where. Hold **Ctrl** (**⌘** on a Mac) to move it freely.",
          },
          {
            type: "p",
            text: "A **Section** (**F**) is a named, tinted area for grouping things. Drag it by its name to move it together with everything inside it, double-click the name to rename it, and pick its color when it's selected. To put something on top of or behind the rest, select it and use **Bring to front** or **Send to back** in its toolbar, or press **]** or **[**. **More → Download as PNG** or **Download as PDF** saves the whole board as a picture. Videos show as empty boxes in the download.",
          },
          {
            type: "p",
            text: "Drag across the empty canvas to select several items, or **Shift**-click them, then move, duplicate or delete them together. On a phone, press and hold an item to start picking several, then tap others to add or remove them. Tap the empty canvas to stop. **Ctrl/⌘ + G** groups the selected items so a click picks them all and they move together; **Ctrl/⌘ + Shift + G** ungroups them. Double-click a grouped item to edit it on its own. **Lock** in the toolbar (**Ctrl/⌘ + Shift + L**) keeps an item from being moved, resized or deleted, handy for a background picture; dragging across it selects what's on top of it. **Ctrl/⌘ + Z** undoes and **Ctrl/⌘ + Shift + Z** redoes, or use the buttons at the top right. **Ctrl/⌘ + C**, **X**, **V** and **D** copy, cut, paste and duplicate.",
          },
          {
            type: "p",
            text: "Select an item and click **Comment** in its toolbar, or open **Comments** at the top of the board. Comments stay on that item, and anyone who can see the board can reply. Items with open comments show a number in their corner; click it to read them. **Resolve** closes a thread once it's sorted, and a reply opens it again. Tick **Show resolved** to see closed threads. The person who made the board, and everyone else in a thread, is notified about new comments. You can delete your own comments.",
          },
          {
            type: "warning",
            text: "A moodboard you haven't shared is visible only to you and the brandbite team.",
          },
        ],
      },
      {
        heading: "Sharing with the customer",
        blocks: [
          {
            type: "steps",
            items: [
              "Open **More** on the moodboard and choose **Link to a request**. Boards started from a request page are already linked.",
              "Choose **Share with customer**.",
            ],
          },
          {
            type: "p",
            text: "The person who created the request is notified, and the customer can then look through the board, but can't change it. **Stop sharing with customer** takes it back. Linking the board to a different request also stops sharing it.",
          },
        ],
      },
      {
        heading: "Customer moodboards",
        blocks: [
          {
            type: "p",
            text: "When a customer attaches a moodboard to a request, you can open it from the request page while the request is assigned to you. It also appears in your list as **From the customer**. These boards are view only.",
          },
        ],
      },
    ],
  },
  {
    slug: "portfolio",
    title: "Your portfolio",
    summary: "Every request you've completed, collected automatically from your approved work.",
    category: "Earnings",
    routes: ["/creative/portfolio"],
    keywords: ["portfolio", "completed work", "showcase", "past jobs"],
    related: ["earnings"],
    sections: [
      {
        heading: "How it works",
        blocks: [
          {
            type: "p",
            text: "Your portfolio fills itself: every request that's approved and marked Done appears here. There's nothing to add or remove by hand.",
          },
          {
            type: "list",
            items: [
              "Each request shows the first image from its final version, with **+N more** when there are others. Non-image files show **No preview**.",
              "Search by title, company, project or category, filter by category, and switch between **Grid** and **List**.",
              "Click a request to open it.",
            ],
          },
          {
            type: "p",
            text: "Your portfolio is private to you.",
          },
        ],
      },
      {
        heading: "Client appreciation",
        feature: "thankYous",
        blocks: [
          {
            type: "p",
            text: "When a customer approves your work, they can thank you with one-tap tags: **Nailed the brief**, **Quick turnaround** and **Great communication**. You get a **A customer thanked you** notification that names the tags and the request.",
          },
          {
            type: "list",
            items: [
              "**Client appreciation** on this page counts each tag you've received, most-given first.",
              "In **Grid** view, a request's card shows the tags it earned.",
              "The same counts are on your **Profile**.",
            ],
          },
          {
            type: "p",
            text: "Customers can also rate a request with stars. Those ratings go to the brandbite team and aren't shown to you. To stop the thank-you notifications, switch off **Customer thank-yous** in your notification settings.",
          },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Account
  // ---------------------------------------------------------------------------
  {
    slug: "profile",
    title: "Your profile, workload and security",
    summary:
      "Name, avatar, email, timezone, working hours, open-request cap, notifications, two-factor and devices.",
    category: "Account",
    routes: ["/creative/profile"],
    keywords: [
      "avatar",
      "name",
      "email",
      "timezone",
      "working hours",
      "cap",
      "workload",
      "two-factor",
      "2fa",
      "sessions",
      "password",
    ],
    related: ["getting-assigned", "settings"],
    sections: [
      {
        heading: "The tabs",
        blocks: [
          {
            type: "list",
            items: [
              { term: "Personal details", text: "your name, avatar, email and timezone." },
              { term: "Workload", text: "your working hours and open-request cap." },
              { term: "Notifications", text: "what you're notified about, in-app and by email." },
              { term: "Security", text: "two-factor authentication." },
              { term: "Sessions", text: "the browsers you're signed in on." },
              { term: "Account management", text: "**Delete my account**. See **Settings**." },
            ],
          },
          {
            type: "p",
            text: "Until you've added your name, working hours and skills, the **Setup checklist** beside the tabs shows what's left.",
          },
        ],
      },
      {
        heading: "Identity and timezone",
        blocks: [
          {
            type: "list",
            items: [
              "Change your **Full name** and click **Save name**.",
              "**Upload avatar** accepts PNG, JPEG, WebP or GIF up to 2 MB.",
              "To change your email, enter the new one, click **Change email**, and open the link we send to the new address.",
              "Pick your **Timezone** and click **Save**, or use **Auto-detect**. Due dates and times are shown in it.",
            ],
          },
        ],
      },
      {
        heading: "Workload",
        blocks: [
          {
            type: "list",
            items: [
              {
                term: "Working hours",
                text: "choose your time zone and your hours for each day. Our team uses them when planning work and is told when you change them.",
              },
              {
                term: "Concurrent task cap",
                text: "the most open requests (1 to 40) you want at once. Once you reach it, auto-assign skips you.",
              },
            ],
          },
          {
            type: "tip",
            text: "Click **Clear** to remove your cap.",
          },
        ],
      },
      {
        heading: "Notifications",
        blocks: [
          {
            type: "p",
            text: "Turn each notification type on or off for **In-app** and **Email**. Changes save instantly. Sign-in and security emails are always sent.",
          },
        ],
      },
      {
        heading: "Two-factor authentication",
        blocks: [
          {
            type: "steps",
            items: [
              "Click **Set up two-factor**, enter your current password and click **Continue**.",
              "Scan the QR code with an authenticator app, or paste the secret.",
              "Enter the code and click **Confirm and enable**.",
              "Save your backup codes. They're shown **only once**.",
            ],
          },
          {
            type: "p",
            text: "With two-factor on, you need a code at every sign-in and email sign-in links can't be used. To turn it off, click **Disable** and confirm with your password.",
          },
        ],
      },
      {
        heading: "Signed-in devices and password",
        blocks: [
          {
            type: "list",
            items: [
              "**Active sessions** lists every browser you're signed in on. Sign one out, or click **Sign out everywhere else**.",
              "To change your password, sign out and use **Forgot password?** on the sign-in page.",
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "settings",
    title: "Settings",
    summary:
      "Skills, availability, payout tiers, notification preferences and deleting your account.",
    category: "Account",
    routes: ["/creative/settings"],
    keywords: ["availability", "pause", "skills", "job types", "payout tiers", "delete account"],
    related: ["getting-assigned", "earnings", "profile"],
    sections: [
      {
        heading: "Skills & expertise",
        blocks: [
          {
            type: "p",
            text: "Tick the services you can handle. Use the search, the category filter and **Selected only** to find them. Each change saves right away. You're only auto-assigned requests that match your skills.",
          },
        ],
      },
      {
        heading: "Availability",
        blocks: [
          {
            type: "p",
            text: "On the **Availability** tab, pause new assignments for **1 hour**, **7 days** or **Until I resume**, then click **Pause working**. Your current requests aren't affected. Click **Continue working** to come back: it's also at the top of the other tabs while you're paused.",
          },
        ],
      },
      {
        heading: "Payout tiers",
        blocks: [
          {
            type: "p",
            text: "Shows your current rate, the base rate, every tier with what it needs, and your progress. Tiers you qualify for are marked **Active**.",
          },
        ],
      },
      {
        heading: "Notifications",
        blocks: [
          {
            type: "p",
            text: "Turn each notification type on or off for **In-app** and **Email**. Changes save instantly, and they're the same choices as under your **Profile**.",
          },
        ],
      },
      {
        heading: "Music while you work",
        feature: "focusPlaylist",
        blocks: [
          {
            type: "p",
            text: "On the **Notifications** tab, **Suggest a playlist when I start work** turns the soundtrack card's suggestions on or off for you. It saves instantly. A playlist the customer picked for their brand still shows when it's off.",
          },
        ],
      },
      {
        heading: "Deleting your account",
        blocks: [
          {
            type: "warning",
            text: "**Delete my account**, on the **Account management** tab, is permanent. Type your email to confirm. You can't delete while you still have open requests or a withdrawal that hasn't been paid, so finish those first (or ask us to reassign a request). Withdraw any remaining balance before you go: there's no way back afterwards.",
          },
        ],
      },
    ],
  },
];
