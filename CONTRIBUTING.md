# Contributing

This repository is a historical archive of the Nova Software codebase family.

## Scope

- Documentation fixes and public-repo hygiene improvements are the most appropriate contributions.
- New feature work, retailer support requests, and modernization projects are outside the intended scope.
- Keep changes small, focused, and easy to review.

## Before Opening A PR

1. Run `./scripts/verify-public-repo.sh`.
2. Confirm you did not add secrets, private certificates, environment files, or generated binaries.
3. Avoid large-formatting passes or unrelated refactors.

## Good PR Candidates

- README corrections
- broken links or incorrect file references
- removal of accidental generated files
- sanitization of leftover placeholder or sensitive material

## What To Avoid

- adding build outputs or machine-specific binaries
- changing the historical behavior of the archived applications unless the change is purely for safe publication
- opening support issues asking how to run or revive the private production stack

