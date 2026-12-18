# Contributing to Volt

1. Create a branch from current main. Keep each change focused.
2. Run `npm test` with Node.js 22 or later. For UI changes, test both narrow and wide screens, keyboard navigation and reduced motion.
3. Open a pull request with the problem, the change, the test results and screenshots for visual work. Remove account details and secrets from screenshots.

## Updating one project

Initialize that submodule, fetch its fork and check out the reviewed commit inside the project directory. From the Volt root, stage only its path and inspect `git diff --cached --submodule=log`. Document the old and new revisions, license changes and compatibility notes in the pull request.

Changes to project source belong in the corresponding fork first. A Volt commit records the selected revision. Avoid tracking an unreviewed moving branch or committing credentials.
