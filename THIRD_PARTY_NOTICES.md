# Third-Party Notices

Orbit includes or relies on third-party software. These components remain the property of their respective authors and are distributed under their own licenses. The MIT license in the repository root applies to Orbit's own material only; it does not replace the licenses of third-party components.

## Direct npm dependencies

The following packages are declared in `package.json`. The version ranges currently use `^7.0.0`; the exact installed versions can vary until a lockfile is committed.

| Package | Declared range | Role | License | Upstream |
| --- | --- | --- | --- | --- |
| `@capacitor/android` | `^7.0.0` | Capacitor Android runtime | MIT | [ionic-team/capacitor](https://github.com/ionic-team/capacitor) |
| `@capacitor/app` | `^7.0.0` | Native app lifecycle integration | MIT | [ionic-team/capacitor-plugins](https://github.com/ionic-team/capacitor-plugins) |
| `@capacitor/core` | `^7.0.0` | Capacitor runtime and bridge | MIT | [ionic-team/capacitor](https://github.com/ionic-team/capacitor) |
| `@capacitor/local-notifications` | `^7.0.0` | Local notification integration | MIT | [ionic-team/capacitor-local-notifications](https://github.com/ionic-team/capacitor-local-notifications) |
| `@capacitor/cli` | `^7.0.0` (development dependency) | Capacitor command-line tooling | MIT | [ionic-team/capacitor](https://github.com/ionic-team/capacitor) |

The upstream projects publish their license texts in their repositories and package distributions. Please retain the applicable notices when redistributing those components.

## Other implementation and build components

- The web interface currently uses system font fallbacks and inline SVG markup; no separately bundled font or icon package was identified in the repository files reviewed.
- Android platform tooling (including the Android SDK, Gradle and platform libraries) may be installed or resolved during a local or CI build. Those tools and libraries are governed by their own terms.
- npm and Gradle may resolve transitive dependencies beyond the direct packages listed above. This repository currently does not include a committed npm lockfile, so this document is not a complete, version-by-version inventory of the resolved dependency tree.

## Keeping this notice accurate

When adding, removing or upgrading dependencies, bundled assets, fonts or icons:

1. Check the exact package or asset license from its upstream source.
2. Add the component, version or declared range, copyright holder (when supplied), license and source link here.
3. Include any required license text or attribution notice when the license requires it.
4. Re-check the resolved npm and Android dependency trees before publishing a release.

If you believe a component or attribution is missing or incorrect, open an issue with the relevant package or asset name and source.
