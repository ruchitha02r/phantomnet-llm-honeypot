# PhantomNet: Generative Cyber-Deception

An LLM-powered honeypot and cyber-deception demonstration environment developed as part of the Infotact Solutions Generative AI internship.

PhantomNet simulates the fictional NexusCore organization using local LLM generation, synthetic filesystem content, a read-only SQL deception engine, session context, persistent telemetry, and a local analyst dashboard.

## Project modules

- **Member 1 — LLM, lore and prompts:** Ollama/Qwen2.5 integration, fictional company lore, prompt templates, context-aware generation, safety guardrails and consistency evaluation.
- **Member 2 — Generative filesystem:** read-only FUSE filesystem, synthetic file generation, deception scenarios and path sandboxing.
- **Member 3 — SQL, context and telemetry:** synthetic read-only SQL, SQLite session context with a 10-minute TTL, and persistent SQLite telemetry.
- **Member 4 — Dashboard and behavior analysis:** Local HTTP/WebSocket dashboard, live threat timeline, interactive attack map with animated connections, severity-based threat indicators, event generator, activity and severity guides, allowlisted synthetic activity adapter, heuristic skill/objective assessment and integration documentation.

## Architecture

```mermaid
flowchart TD
    A[Simulated Security Activity] --> B[Activity Adapter]
    B --> C[Behavior Analysis]
    C --> D[Telemetry Storage]
    D --> E[HTTP / WebSocket Backend]
    E --> F[Security Dashboard]

    G[Ollama / Qwen2.5] --> H[LLM Integration]
    H --> I[Prompt Templates and Guardrails]
    I --> J[Generative Deception]

    K[Deception Scenarios] --> L[Read-only FUSE Filesystem]
    J --> L

```
## Quick start (local dashboard)

Use Python 3.11 for the repository's reproducible environment:

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt pytest
python -m pytest -q
python -m integration.websocket
```

Open http://127.0.0.1:8765. The dashboard uses synthetic activity only and persists events in SQLite. It does not require Ollama or a mounted FUSE filesystem.

For Windows Command Prompt, create the environment with `py -3.11 -m venv .venv` and activate it with `.venv\Scripts\activate.bat`.

## Optional components

- Install and start Ollama, then run `ollama pull qwen2.5:7b`, for LLM-backed content generation.
- FUSE mounting requires a supported FUSE environment; use Linux/macOS or an appropriately configured WSL2 environment.
- `requirements-vector.txt` contains an optional ChromaDB development dependency. The currently integrated session context implementation is SQLite-backed; ChromaDB semantic retrieval is not yet integrated.

## Tests and verification

Run `python -m pytest -q` and the compile command in [docs/deployment.md](docs/deployment.md). GitHub Actions on the integrated `main` commit `301091137745f2251e440623c0b12930f4903a7a` completed successfully on 2026-12-03: **118 tests passed**, followed by successful application-module compilation. Re-run both commands locally before presenting the demo.

## Dashboard features

- Real-time simulated threat event timeline using WebSocket updates.
- Interactive attack map with animated connections between simulated sources and the honeypot.
- Severity-based threat indicators (Low, Medium, High and Critical).
- Dashboard metrics and activity visualizations.
- Event generator for controlled synthetic security scenarios.
- Session-based event tracking.
- Activity Guide explaining simulated attack behaviours.
- Severity Guide explaining threat risk levels.
- Manual dashboard refresh and live event updates.

## Deployment status

The current deliverable is a **local demonstration**, not a production-ready or public deployment. The network module accepts normalized, allowlisted synthetic activity labels; it does not sniff packets or implement eBPF/iptables traffic routing. The dashboard is a lightweight browser JavaScript application, not a React build. See [docs/dashboard.md](docs/dashboard.md) and [docs/deployment.md](docs/deployment.md) for limitations and the remaining deployment checklist.

## Safety

Use fictional data and synthetic activity only. Do not connect real employee/customer data, production databases, credentials, or uncontrolled network traffic. The dashboard is unauthenticated and must remain bound to loopback.
