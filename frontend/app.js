const $ = (id) => document.getElementById(id);

const riskColors = {
  low: "#55c58b",
  medium: "#e8b45e",
  high: "#d94b55",
  critical: "#ff777f"
};

function addText(parent, tag, className, value) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = value ?? "—";
  parent.appendChild(element);
  return element;
}

function renderActivityChart(events) {
  const container = $("activity-chart");
  container.replaceChildren();

  const counts = {};
  events.forEach(event => {
    const name = event.event_type || "unknown";
    counts[name] = (counts[name] || 0) + 1;
  });

  const entries = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);

  if (!entries.length) {
    addText(container, "p", "empty", "No activity recorded yet.");
    return;
  }

  const max = Math.max(...entries.map(entry => entry[1]));

  entries.forEach(([name, count]) => {
    const bar = document.createElement("div");
    bar.className = "activity-bar";
    bar.style.height = `${Math.max(8, count / max * 100)}%`;
    bar.title = `${name}: ${count} events`;
    container.appendChild(bar);
  });
}

function renderRiskDistribution(events) {
  const counts = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0
  };

  events.forEach(event => {
    const risk = (event.risk_level || "").toLowerCase();
    if (risk in counts) counts[risk]++;
  });

  const total = events.length;
  $("risk-total").textContent = total;

  let current = 0;
  const segments = Object.entries(counts).map(([risk, count]) => {
    const start = current;
    current += total ? count / total * 360 : 0;
    return `${riskColors[risk]} ${start}deg ${current}deg`;
  });

  $("risk-donut").style.background = total
    ? `conic-gradient(${segments.join(",")})`
    : "#444";

  const legend = $("risk-legend");
  legend.replaceChildren();

  Object.entries(counts).forEach(([risk, count]) => {
    const item = document.createElement("div");
    item.className = "legend-item";

    const dot = document.createElement("span");
    dot.className = "legend-dot";
    dot.style.background = riskColors[risk];

    item.append(dot);
    addText(item, "span", "", `${risk.toUpperCase()} · ${count}`);
    legend.appendChild(item);
  });
}

function renderSessions(events) {
  const container = $("session-activity");
  container.replaceChildren();

  const sessions = new Map();

  events.forEach(event => {
    const id = event.session_id || "unknown";

    if (!sessions.has(id)) {
      sessions.set(id, {
        count: 0,
        risk: event.risk_level || "unknown"
      });
    }

    const session = sessions.get(id);
    session.count++;
  });

  const entries = [...sessions.entries()].slice(0, 8);

  if (!entries.length) {
    addText(container, "p", "empty", "No sessions recorded yet.");
    return;
  }

  entries.forEach(([id, info]) => {
    const card = document.createElement("article");
    card.className = "session-card";

    addText(card, "strong", "", id);
    addText(card, "small", "", `${info.count} recorded events`);

    const risk = addText(
      card,
      "span",
      `risk risk-${info.risk.toLowerCase()}`,
      info.risk
    );

    risk.classList.add("session-risk");
    container.appendChild(card);
  });
}

function renderEvents(events) {
  const container = $("events-body");
  container.replaceChildren();

  if (!events.length) {
    addText(container, "p", "empty", "No events recorded yet.");
    return;
  }

  events.forEach(event => {
    const risk = (event.risk_level || "unknown").toLowerCase();
    const card = document.createElement("article");
    card.className = `event-card risk-${risk}`;

    const main = document.createElement("div");
    main.className = "event-main";

    addText(main, "strong", "", event.event_type || "Unknown activity");

    const timestamp = event.timestamp
      ? new Date(event.timestamp).toLocaleString()
      : "Time unavailable";

    addText(main, "small", "", timestamp);

    const details = document.createElement("div");
    details.className = "event-detail";

    addText(details, "div", "", `Session: ${event.session_id || "—"}`);

    const behavior = event.metadata?.behavior || {};

    addText(
      details,
      "small",
      "",
      `Skill: ${behavior.skill_level || "—"} · Objective: ${behavior.likely_objective || "—"}`
    );

    const badge = addText(
      card,
      "span",
      `risk risk-${risk}`,
      risk
    );

    card.append(main, details, badge);
    container.appendChild(card);
  });
}

async function refreshDashboard() {
  try {
    const [healthRes, eventsRes] = await Promise.all([
      fetch("/api/health"),
      fetch("/api/events?limit=100")
    ]);

    if (!healthRes.ok || !eventsRes.ok) {
      throw new Error("Unable to load dashboard data");
    }

    const health = await healthRes.json();
    const data = await eventsRes.json();
    const events = data.events || [];

    $("connection-label").textContent = "Connected";
    $("connection-dot").classList.add("connected");

    $("metric-events").textContent = health.event_count;
    $("metric-high").textContent =
      events.filter(e =>
        ["high", "critical"].includes(
          (e.risk_level || "").toLowerCase()
        )
      ).length;

    $("metric-sessions").textContent =
      new Set(events.map(e => e.session_id)).size;

    $("metric-status").textContent = health.status;
    $("metric-database").textContent = health.database;
    $("event-count").textContent = `${events.length} events shown`;

    renderActivityChart(events);
    renderRiskDistribution(events);
    renderSessions(events);
    renderEvents(events);

  } catch (error) {
    $("connection-label").textContent = "Disconnected";
    $("connection-dot").classList.remove("connected");
    $("metric-status").textContent = "Offline";
    console.error("Dashboard refresh failed:", error);
  }
}
const actionDescriptions = {
  port_scan: "Scanning for open network ports",
  host_discovery: "Discovering active hosts on the network",
  file_discovery: "Searching for accessible files and directories",
  service_enumeration: "Identifying running network services",
  credential_probing: "Testing simulated login credentials",
  secret_key_discovery: "Attempting to locate exposed secret keys",
  ransomware_activity: "Simulating ransomware-like file activity"
};

function updateActionDescription() {
  $("action").value = actionDescriptions[$("activity").value];
}

$("activity").addEventListener("change", updateActionDescription);
updateActionDescription();
$("event-form").addEventListener("submit", async (e) => {
  e.preventDefault();

  const button = $("submit-event");
  const message = $("form-message");
  button.disabled = true;

  try {
    const response = await fetch("/api/demo/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        activity: $("activity").value,
        session_id: $("session-id").value.trim(),
        action: $("action").value.trim()
      })
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "Could not record event");
    }

    message.textContent = "Event recorded successfully.";
    message.classList.remove("error");

    $("session-id").value = "demo-" + Date.now();

    await refreshDashboard();

  } catch (error) {
    message.textContent = "Error: " + error.message;
    message.classList.add("error");
  } finally {
    button.disabled = false;
  }
});

$("refresh").addEventListener("click", async () => {
  const button = $("refresh");
  button.disabled = true;
  button.textContent = "Refreshing...";

  try {
    await refreshDashboard();
    button.textContent = "Updated ✓";
  } finally {
    button.disabled = false;

    setTimeout(() => {
      button.textContent = "Refresh ↻";
    }, 1500);
  }
});

function renderAttackLines() {
  const map = $("attack-map");
  const svg = $("attack-lines");
  const honeypot = map?.querySelector(".honeypot-node");

  if (!map || !svg || !honeypot) return;

  const mapRect = map.getBoundingClientRect();
  svg.setAttribute("viewBox", `0 0 ${map.clientWidth} ${map.clientHeight}`);
  svg.innerHTML = "";

  const target = honeypot.getBoundingClientRect();
  const targetX = target.left + target.width / 2 - mapRect.left;
  const targetY = target.top + target.height / 2 - mapRect.top;

  [...$("attack-nodes").children].forEach(node => {
    const source = node.getBoundingClientRect();

    const line = document.createElementNS(
      "http://www.w3.org/2000/svg", "line"
    );

    line.setAttribute("x1", source.left + source.width / 2 - mapRect.left);
    line.setAttribute("y1", source.top + source.height / 2 - mapRect.top);
    line.setAttribute("x2", targetX);
    line.setAttribute("y2", targetY);

    svg.appendChild(line);
  });
}

function renderAttackNode(event) {
  const container = $("attack-nodes");
  if (!container || !event.source_ip) return;

  const existing = [...container.children].find(
    node => node.dataset.ip === event.source_ip
  );

  if (existing) {
    const risk = (event.risk_level || "low").toLowerCase();
    existing.className = `attack-node ${risk}`;
    existing.querySelector("small").textContent =
      `${event.risk_level || "UNKNOWN"} · ${Number(event.risk_score || 0)}/100`;
    renderAttackLines();
    return;
  }

  const node = document.createElement("div");
  const risk = (event.risk_level || "low").toLowerCase();
  node.className = `attack-node ${risk}`;
  node.dataset.ip = event.source_ip;

  const positions = [
    ["12%", "18%"], ["78%", "15%"],
    ["15%", "72%"], ["80%", "70%"],
    ["42%", "8%"], ["45%", "82%"]
  ];

  const position = positions[container.children.length % positions.length];
  node.style.left = position[0];
  node.style.top = position[1];

  addText(node, "strong", "", event.source_ip);
  addText(
    node,
    "small",
    "",
    `${event.risk_level || "UNKNOWN"} · ${Number(event.risk_score || 0)}/100`
  );

  container.appendChild(node);
  renderAttackLines();
}
const socket = new WebSocket(`${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}/ws`);

socket.onopen = () => {
  $("connection-label").textContent = "Live";
  $("connection-dot").classList.add("connected");
};

socket.onmessage = (message) => {
  try {
    const event = JSON.parse(message.data);
    const counter = $("map-event-count");
    if (counter) {
      counter.textContent = Number(counter.textContent || 0) + 1;
    }
    renderAttackNode(event);
    const timeline = $("threat-timeline");

    if (!timeline) return;

    const card = document.createElement("article");
    card.className = "event-card";

    addText(card, "strong", "", event.event_type || "Unknown activity");
    addText(card, "small", "", `Source IP: ${event.source_ip || "Unknown"}`);
    addText(card, "small", "", `Session: ${event.session_id || "—"}`);
    addText(card, "small", "", event.payload || "No payload");

    timeline.prepend(card);

    while (timeline.children.length > 8) {
      timeline.lastElementChild.remove();
    }
  } catch (error) {
    console.error("Invalid WebSocket event:", error);
  }
};

socket.onclose = () => {
  $("connection-label").textContent = "API only";
  $("connection-dot").classList.remove("connected");
};

socket.onerror = () => {
  $("connection-label").textContent = "API only";
  $("connection-dot").classList.remove("connected");
};

refreshDashboard();
setInterval(refreshDashboard, 3000);

socket.onopen = () => {
  $("connection-label").textContent = "Connected";
};

socket.onclose = () => {
  $("connection-label").textContent = "API only";
};

socket.onerror = () => {
  $("connection-label").textContent = "API only";
};

refreshDashboard();
setInterval(refreshDashboard, 3000);

window.addEventListener("resize", renderAttackLines);
