# Guide for future contributors

I’m [Esubalew](https://github.com/esubaleww), the creator and sole developer of Zinab. I built and maintain both the frontend and backend. I use pull requests to record my changes and the checks I ran. If you contribute in the future, the steps below explain how to prepare a change.

## Start a change

Read [AGENTS.md](AGENTS.md) and the relevant installed Next.js guide. Use a short feature branch from an updated `main`. Keep each change focused and include the regression test that explains it.

## Check the result

1. Run `npm ci`, `npm test`, `npm run lint`, `npm run typecheck` and `npm run build`.
2. Exercise the relevant flow on a narrow screen and a desktop. Check all affected languages, zero values, missing readings, provider failures and a rapid location change.
3. Keep personal data, recordings, API credentials and real field coordinates out of fixtures, screenshots and PR descriptions.
4. Update [the API guide](docs/api-spec.md) when contracts change. Cite the source for new crop claims and identify any review still needed.
5. Push with Git and open a pull request with `gh pr create`. Describe visible changes, verification, service dependencies and remaining field checks.

The [pilot checklist](docs/field-testing.md) covers evaluation that automated tests cannot establish.
