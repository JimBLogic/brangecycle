# BrangeCycle hosting disclosure candidate / Candidata de información del alojamiento (30 Dec 2026)

**Draft only / Solo borrador.** The public beta remains on Sites v82 and the development repository stays private. This branch is a source candidate; the deployed-source manifest is intentionally retained as historical evidence of v82, not regenerated from this unapproved candidate. Update it only from the actual deployed source after approval and verification.

La beta pública permanece en Sites v82 y el repositorio de desarrollo sigue siendo privado. Esta rama es una candidata de código; se conserva el manifiesto de fuentes desplegadas como evidencia histórica de v82 y no se regenera a partir de esta candidata. Actualizarlo únicamente desde la fuente realmente desplegada tras la aprobación y verificación.

- One public home-page HTTP response on 30 December included `Set-Cookie` for `__cf_bm`. Only the cookie observation is documented, no value. / Una respuesta HTTP pública de portada incluyó dicha cookie; no se documenta su valor.
- The provider identifies bot protection and 30 minutes of continuous inactivity before expiry. / El proveedor identifica protección contra bots y caducidad tras 30 minutos de inactividad continua.
- Sites automatic aggregate analytics are separate from app storage and code. / La analítica automática agregada de Sites es independiente del almacenamiento y código propios.
- Evidence is not a full live cookie inventory, proof of retention, or legal compliance; consent applicability and platform terms still need review. / No es un inventario completo, prueba de conservación ni cumplimiento jurídico; quedan por revisar el consentimiento y las condiciones de la plataforma.
- No changes to data, formulas, ingestion, credentials, hosting settings or repository visibility. / Sin cambios de datos, fórmulas, ingesta, credenciales, alojamiento ni visibilidad.

Official references / Fuentes oficiales:
- https://learn.chatgpt.com/docs/sites/managing-a-site#review-site-analytics
- https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/#__cf_bm-cookie-for-cloudflare-bot-products
- https://help.openai.com/articles/20001340

Verification entry point / Comprobación: from `sites-current/`, `node --test tests/privacy-disclosure.test.mjs`; then the standard full test/lint/typecheck/build suite on a verified environment before publication. Source-text checks are not a browser or host test.
