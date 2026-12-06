# PAEP Trainer

App local para practicar las 5 secciones de la PAEP (Tec de Monterrey) con retroalimentación inmediata, simulacros cronometrados, repaso de errores y panel de debilidades.

```bash
npm install
npm run dev        # http://localhost:5173
npm run validate   # valida el banco y recalcula las respuestas numéricas
npm test           # pruebas de la lógica (progreso, repaso, estadísticas)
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

## Qué hay en la app

- **Inicio**: cuenta regresiva al examen, meta diaria, racha y un *plan de hoy* (repasar errores, tema más débil, preguntas nuevas, simulacro).
- **Práctica** por sección/tema o mixta: toca una opción y tócala otra vez para confirmar (o activa *Respuesta rápida* en Ajustes). Explicación y tip inmediatos.
- **Simulacro** por bloques cronometrados; si sales o iOS cierra la app, se puede **reanudar**. Guarda el historial de resultados.
- **Errores**: lista para leer tus fallos con la respuesta correcta y la explicación, y repaso activo (sale tras 2 aciertos seguidos).
- **Progreso**: aciertos totales y recientes, preguntas por día, tiempos por sección, historial de simulacros y debilidades por tema.
- **Ajustes**: fecha del examen, meta diaria, preguntas por ronda, tamaño de letra, modo oscuro, respaldo como archivo (compartir/importar).

## Dónde ajustar cosas

- **Simulacro** (preguntas y minutos por bloque, orden), fecha del examen por defecto, ronda y meta: `src/config/exam.ts`. Los valores del simulacro son de ejemplo, no oficiales.
- **Banco de preguntas**: `src/data/<sección>.json`. Campo `check` = expresión JS que recalcula la respuesta numérica (`npm run verify-math`).
- **Formulario**: `src/data/cheatsheet.md`.
- **Material oficial**: ponlo en `material/` y marca las preguntas extraídas con `"source": "material-oficial: <archivo>, p. X"`.

Una pregunta sale del repaso al contestarla bien 2 veces seguidas. El progreso vive en `localStorage` (con copia de respaldo automática); en Ajustes puedes guardarlo como archivo e importarlo.

## Usar desde el celular (GitHub Pages)

Cada push a `main` publica la app en `https://gmpoop.github.io/paep/` (workflow `.github/workflows/pages.yml`).
Una sola vez: **Settings → Pages → Source: GitHub Actions**. En el celular, ábrela y usa "Agregar a pantalla de inicio" para instalarla; funciona sin conexión desde la primera visita (el service worker precarga toda la app) y avisa cuando hay versión nueva.
El progreso se guarda en cada dispositivo por separado; para pasarlo entre la compu y el celular usa Exportar/Importar en Ajustes.
