export function generateScriptableWidgetCode(
  baseUrl: string,
  token: string
): string {
  const cleanUrl = baseUrl.replace(/\/+$/, '');
  const safeToken = token || 'YOUR_GROUNDED_API_TOKEN';
  return `// Grounded — Scriptable iOS Home/Lock Screen Widget
// Paste this into the free Scriptable app on your iPhone.
const API_URL = "${cleanUrl}/api/widget?token=${safeToken}";

async function run() {
  const req = new Request(API_URL);
  req.timeoutInterval = 10;
  const data = await req.loadJSON();

  const w = new ListWidget();
  const bg = new LinearGradient();
  bg.colors = [new Color("#090d16"), new Color("#111a2e")];
  bg.locations = [0, 1];
  w.backgroundGradient = bg;
  w.setPadding(14, 16, 14, 16);
  w.url = "${cleanUrl}/checkin";

  const header = w.addStack();
  header.centerAlignContent();
  const title = header.addText("GROUNDED • " + data.timeBucket.toUpperCase());
  title.font = Font.boldSystemFont(11);
  title.textColor = new Color("#818cf8");
  header.addSpacer();
  const mom = header.addText(data.momentumScore + "%");
  mom.font = Font.boldRoundedSystemFont(13);
  mom.textColor = new Color("#2dd4bf");

  w.addSpacer(8);

  if (data.focusHabits.length === 0) {
    const done = w.addText("All Right Now habits done!");
    done.font = Font.semiboldSystemFont(14);
    done.textColor = Color.white();
  } else {
    for (const h of data.focusHabits.slice(0, 3)) {
      const row = w.addText("• " + h.label);
      row.font = Font.mediumSystemFont(13);
      row.textColor = new Color("#e2e8f0");
      row.lineLimit = 1;
      w.addSpacer(4);
    }
  }

  w.addSpacer();
  const footer = w.addText(
    (data.lowBatteryMode ? "Low-Battery Mode • " : "") +
    data.remainingCount + " remaining • Tap to check in"
  );
  footer.font = Font.systemFont(10);
  footer.textColor = new Color("#94a3b8");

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
