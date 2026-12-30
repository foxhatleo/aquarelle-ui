# Security

Report suspected vulnerabilities privately to [aquarelle-ui@d.leoliang.com](mailto:aquarelle-ui@d.leoliang.com).
Keep details out of issues, pull requests and public discussions.

Include affected package versions, expected and actual behavior, impact and a minimal example containing synthetic
data. Never include keys, credentials, session material, personal records or production access. Maintainers should
acknowledge receipt within five working days, coordinate a fix privately and agree on disclosure timing.

The latest minor release of the current major version receives security fixes. Earlier versions are considered
individually when an upgrade cannot mitigate a serious issue.

The provider accepts developer-controlled configuration. Keep untrusted input out of CSS, styles, HTML and theme
options. Prose styles do not sanitize HTML. Generate a fresh document nonce on the server when using a nonce-based
policy. Review dependency and lockfile changes before installation. New versions wait three days before they can be
installed. The weekly security workflow checks all dependencies, including build tools, for known vulnerabilities.
Report suspicious artifacts through the same private route.
