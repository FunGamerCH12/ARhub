# Contributing to Orbit

Thanks for considering a contribution to Orbit. Contributions should improve reliability, usability, accessibility or maintainability without making the app unnecessarily complex.

## Before you start

- Check the existing issues and pull requests to avoid duplicate work.
- For a substantial feature or a change to the app's architecture, open an issue first to discuss the scope.
- Keep changes focused. Avoid unrelated formatting or refactoring in the same pull request.
- Do not include passwords, signing keys, API tokens, personal data or other secrets in commits, screenshots or issue reports.

## Development setup

Orbit is a web application packaged for Android with Capacitor.

1. Install a current Node.js LTS release and npm.
2. Clone this repository and install its dependencies with `npm install`.
3. Review `capacitor.config.json` and the scripts in `package.json`.
4. For Android work, set up the Android SDK and the required Java/Gradle environment.
5. Run the project using the workflow appropriate to your local setup. The `sync` npm script runs `npx cap sync android`; an Android platform directory may need to be generated or available before using it.

The main web application is in `www/`. Android-specific source and resources are in `android-native/` and `android-res/`. Build automation is in `.github/workflows/`.

## Code and change guidelines

- Preserve the existing vanilla HTML, CSS and JavaScript approach unless a change has been discussed first.
- Keep the interface mobile-first and test narrow Android-sized viewports.
- Match the existing visual language and support both available themes.
- Prefer accessible semantic HTML, clear labels, visible focus states and touch-friendly controls.
- Keep user data handling transparent. Do not introduce analytics, remote data collection or new network services without documenting the behavior and its privacy implications.
- Keep native Android changes compatible with the Capacitor version declared in `package.json`.
- Update documentation when setup steps, features, permissions or behavior change.
- Add or update tests when a suitable test framework exists. Do not claim tests passed unless they were actually run.

## Pull request checklist

Before opening a pull request:

- [ ] Explain the problem and the reason for the change.
- [ ] Describe the behavior users will notice.
- [ ] Keep the pull request limited to one coherent change.
- [ ] Test the affected flow in a browser and, when applicable, on Android.
- [ ] Check both light and dark themes where the change affects styling.
- [ ] Check the browser console and Android build output for new errors.
- [ ] Update relevant documentation.
- [ ] Confirm that no secrets, generated signing files or unrelated user data are included.
- [ ] Add third-party notices and license information for any new dependency or asset.

## Submitting a pull request

1. Fork the repository.
2. Create a descriptive branch for your change.
3. Commit focused changes with clear messages.
4. Push the branch to your fork.
5. Open a pull request describing the motivation, implementation and testing performed.

Be respectful and constructive in discussions. Contributions may be revised or declined when they do not fit the project's direction, introduce avoidable risk or lack enough information to review.
