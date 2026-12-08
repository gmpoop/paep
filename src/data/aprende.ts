/**
 * Lecciones de "Aprende fácil": cada fórmula cuantitativa explicada en lenguaje
 * sencillo (qué es, por qué funciona, cuándo usarla) con ejemplos paso a paso.
 * `topic` coincide con el `topic` de las preguntas cuantitativas para enlazar
 * la lección con sus ejercicios de la app.
 */
import kit from './aprende/00-kit.md?raw'
import porcentajes from './aprende/01-porcentajes.md?raw'
import fracciones from './aprende/02-fracciones.md?raw'
import razones from './aprende/03-razones.md?raw'
import ecuaciones from './aprende/04-ecuaciones.md?raw'
import sistemas from './aprende/05-sistemas.md?raw'
import exponentes from './aprende/06-exponentes.md?raw'
import geometria from './aprende/07-geometria.md?raw'
import estadistica from './aprende/08-estadistica.md?raw'
import probabilidad from './aprende/09-probabilidad.md?raw'
import problemas from './aprende/10-problemas.md?raw'
import comparacion from './aprende/11-comparacion.md?raw'
import conjuntos from './aprende/12-conjuntos.md?raw'
import calculo from './aprende/13-calculo.md?raw'
import ciencias from './aprende/14-ciencias.md?raw'

export interface Lesson {
  id: string
  title: string
  icon: string
  /** Qué fórmulas cubre, en una línea. */
  sub: string
  topic?: string
  body: string
}

export const LESSONS: Lesson[] = [
  { id: 'kit', title: 'Kit de supervivencia', icon: '🧰', sub: 'Las 10 fórmulas que más rinden y trampas clásicas', body: kit },
  { id: 'porcentajes', title: 'Porcentajes', icon: '💯', sub: 'Descuentos, aumentos, cambio %, interés', topic: 'porcentajes', body: porcentajes },
  { id: 'fracciones', title: 'Fracciones', icon: '🍕', sub: 'Sumar, multiplicar, dividir y comparar', topic: 'fracciones', body: fracciones },
  { id: 'razones', title: 'Razones y proporciones', icon: '⚖️', sub: 'Repartos y regla de tres directa e inversa', topic: 'razones y proporciones', body: razones },
  { id: 'ecuaciones', title: 'Ecuaciones', icon: '🟰', sub: 'Lineales, con fracciones y cuadráticas', topic: 'ecuaciones', body: ecuaciones },
  { id: 'sistemas', title: 'Sistemas de ecuaciones', icon: '🔀', sub: 'Suma, sustitución y cómo plantearlos', topic: 'sistemas de ecuaciones', body: sistemas },
  { id: 'exponentes', title: 'Exponentes y radicales', icon: '🔢', sub: 'Leyes, raíces y productos notables', topic: 'exponentes y radicales', body: exponentes },
  { id: 'geometria', title: 'Geometría', icon: '📐', sub: 'Áreas, Pitágoras, volúmenes y ángulos', topic: 'geometría', body: geometria },
  { id: 'estadistica', title: 'Estadística', icon: '📊', sub: 'Media, mediana, moda y rango', topic: 'estadística', body: estadistica },
  { id: 'probabilidad', title: 'Probabilidad', icon: '🎲', sub: 'Básica, complemento, "y", "o" y sin reemplazo', topic: 'probabilidad', body: probabilidad },
  { id: 'problemas', title: 'Problemas con texto', icon: '🚗', sub: 'Velocidad, trabajo conjunto, mezclas y edades', topic: 'problemas con texto', body: problemas },
  { id: 'comparacion', title: 'Comparación de cantidades', icon: '🆚', sub: 'Columna A vs. B y qué números probar', topic: 'comparación de cantidades', body: comparacion },
  { id: 'conjuntos', title: 'Conjuntos', icon: '⭕', sub: 'Unión, intersección, complemento y Venn', topic: 'conjuntos', body: conjuntos },
  { id: 'calculo', title: 'Cálculo básico', icon: '📈', sub: 'Derivada de potencias, máximos y áreas', topic: 'cálculo', body: calculo },
  { id: 'ciencias', title: 'Ciencias naturales', icon: '🔬', sub: 'Velocidad, fuerza, densidad y balanceo', topic: 'ciencias naturales', body: ciencias },
]

export const LESSON_BY_TOPIC: Map<string, Lesson> = new Map(LESSONS.filter((l) => l.topic).map((l) => [l.topic!, l]))
