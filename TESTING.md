# Testing And Deploy Policy

## Current test command

Run the backend regression suite from the project root:

```bash
make test-backend
```

If `make` is unavailable, use:

```bash
python3 -m unittest discover -s backend/tests -v
```

## Release gate

- Any feature change or bug fix that changes behavior must update or add tests in the same change.
- Deployment is blocked until the relevant tests pass locally.
- Run `make predeploy` before shipping to confirm the test gate.

## Notes

- The current automated coverage is focused on backend service logic that can run without external APIs.
- This matches the implementation plan's backend-heavy MVP scope for cache and indicator calculations.
- The walkthrough's chart rendering, indicator toggles, asset switching, and watchlist flows are still manual verification items until frontend and API integration tests are added.
- If the local Python environment does not yet have backend dependencies installed, set that up first with `backend/requirements.txt`, then rerun the commands above.

## Manual checks still expected

- Verify `/api/assets/presets` and `/api/series` end-to-end once backend dependencies are installed.
- Verify chart rendering for candles, MA, Ichimoku, and Bollinger Bands in the browser.
- Verify asset switching, interval changes, and watchlist persistence in `localStorage`.
- Verify Docker Compose startup and mobile access flows before release.
