export function generateScriptableWidgetCode(
  baseUrl: string,
  token: string
): string {
  const cleanUrl = baseUrl.replace(/\/+$/, '');
  const safeToken = token || 'YOUR_GROUNDED_API_TOKEN';
  return `// Grounded — Scriptable iOS Home/Lock Screen Widget (Slate & Sage)
// Paste this into the free Scriptable app on your iPhone.
const API_URL = "${cleanUrl}/api/widget?token=${safeToken}";

async function run() {
  const req = new Request(API_URL);
  req.timeoutInterval = 10;
  const data = await req.loadJSON();

  const w = new ListWidget();
  const bg = new LinearGradient();
  bg.colors = [new Color("#14181c"), new Color("#1f262c")];
  bg.locations = [0, 1];
  w.backgroundGradient = bg;
  w.setPadding(14, 16, 14, 16);
  w.url = "${cleanUrl}/checkin";

  const header = w.addStack();
  header.centerAlignContent();
  const title = header.addText("GROUNDED · " + data.timeBucket.toUpperCase());
  title.font = Font.semiboldSystemFont(11);
  title.textColor = new Color("#7d9db8");
  header.addSpacer();
  const mom = header.addText(data.momentumScore + "%");
  mom.font = Font.boldRoundedSystemFont(13);
  mom.textColor = new Color("#7ea88e");

  w.addSpacer(8);

  if (data.focusHabits.length === 0) {
    const done = w.addText("This window is clear.");
    done.font = Font.semiboldSystemFont(14);
    done.textColor = new Color("#ede9e0");
  } else {
    for (const h of data.focusHabits.slice(0, 3)) {
      const row = w.addText("· " + h.label);
      row.font = Font.mediumSystemFont(13);
      row.textColor = new Color("#ede9e0");
      row.lineLimit = 1;
      w.addSpacer(4);
    }
  }

  w.addSpacer();
  const footer = w.addText(
    (data.lowBatteryMode ? "Low-Battery · " : "") +
    data.remainingCount + " remaining · Tap to check in"
  );
  footer.font = Font.systemFont(10);
  footer.textColor = new Color("#9aa3aa");

  if (config.runsInWidget) {
    Script.setWidget(w);
  } else {
    await w.presentMedium();
  }
  Script.complete();
}

await run();
`;
}
