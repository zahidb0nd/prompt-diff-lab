# Prompt Diff Lab

A zero-API-key, client-side **prompt engineering workbench** for comparing prompt versions, estimating multi-model token costs, linting for prompt-injection traps, and testing `{{variable}}` substitutions locally.

## Features
- **Word-Level LCS Diff** - instantly visualize what changed between baseline (`A`) and hardened (`B`) prompts.
- **Injection & Quality Linter** - catches undelimited `{{variables}}`, jailbreak-like phrasing, missing output format specs, and conflicting length constraints.
- **Multi-Model Cost Estimator** - compares token estimates across GPT-4o, Claude Sonnet 4, Gemini 2.5 Flash, and Llama 3.3 70B (Groq) per call and per 10k calls.
- **Live Variable Expansion Preview** - test substitutions without sending data to any external server.

## Run Locally
Open `index.html` in your browser, or run the unit tests:

```bash
node --test lab.test.js
```

## License
MIT © Zahid Hussain
