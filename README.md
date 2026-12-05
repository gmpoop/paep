# PAEP Trainer

App local para practicar las 5 secciones de la PAEP (Tec de Monterrey) con retroalimentación inmediata, simulacros cronometrados, repaso de errores y panel de debilidades.

```bash
npm install
npm run dev        # http://localhost:5173
npm run validate   # valida el banco y recalcula las respuestas numéricas
```

Requiere Node ≥ 22.18 (los scripts `.ts` corren directo con Node).

## Atajos

| Tecla | Acción |
|---|---|
| `1–5` / `A–E` | elegir opción |
| `Enter` / `Espacio` | confirmar / siguiente |
| `F` | marcar para repasar |
| `Esc` | volver al inicio (en simulacro, `Esc` dos veces) |
| Inicio: `1–5`, `M`, `S`, `R`, `D` | sección, mixta, simulacro, repaso, debilidades |
| Simulacro: `←` / `→` | pregunta anterior / siguiente |

## Dónde ajustar cosas

- **Simulacro** (preguntas y minutos por bloque, orden): `src/config/exam.ts`. Los valores actuales son de ejemplo, no oficiales.
- **Banco de preguntas**: `src/data/<sección>.json`. Campo `check` = expresión JS que recalcula la respuesta numérica (`npm run verify-math`).
- **Formulario**: `src/data/cheatsheet.md`.
- **Material oficial**: ponlo en `material/` y marca las preguntas extraídas con `"source": "material-oficial: <archivo>, p. X"`.

Una pregunta sale del repaso al contestarla bien 2 veces seguidas. El progreso vive en `localStorage`; en Ajustes puedes exportarlo/importarlo como JSON.

## Usar desde el celular (GitHub Pages)

Cada push a `main` publica la app en `https://gmpoop.github.io/paep/` (workflow `.github/workflows/pages.yml`).
Una sola vez: **Settings → Pages → Source: GitHub Actions**. En el celular, ábrela y usa "Agregar a pantalla de inicio" para instalarla; funciona sin conexión después de la primera visita.
El progreso se guarda en cada dispositivo por separado; para pasarlo entre la compu y el celular usa Exportar/Importar en Ajustes.
