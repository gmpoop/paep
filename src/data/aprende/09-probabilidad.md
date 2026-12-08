# Probabilidad

> En una frase: **probabilidad = lo que quieres ÷ todo lo que puede pasar**. Siempre da un número entre 0 (imposible) y 1 (seguro).

## 📐 Probabilidad básica

**P(A) = casos favorables ÷ casos posibles**

**¿Por qué?** Si todos los resultados son igual de probables, tu "parte del pastel" es cuántos te sirven entre el total.

**Ejemplo paso a paso**: una bolsa tiene 3 rojas, 5 azules y 2 verdes. ¿Probabilidad de sacar azul?

1. Favorables (azules): 5
2. Posibles (todas): 3 + 5 + 2 = 10
3. P = 5/10 = **1/2**

## 📐 El complemento ("que NO pase")

**P(no A) = 1 − P(A)**

**¿Cuándo?** Cuando te piden "al menos uno" o "que no salga". Muchas veces es más fácil calcular lo contrario.

**Ejemplo**: probabilidad de que en un dado **no** salga 6: 1 − 1/6 = **5/6**.

## 📐 Eventos independientes ("y")

**P(A y B) = P(A) × P(B)**

**¿Por qué?** Si uno no afecta al otro, de cada resultado del primero salen todas las opciones del segundo. Multiplicar cuenta todas las combinaciones.

**Ejemplo paso a paso**: lanzas una moneda y un dado. ¿Probabilidad de águila y 6?

1. P(águila) = 1/2
2. P(6) = 1/6
3. P(ambos) = 1/2 × 1/6 = **1/12**

## 📐 Eventos excluyentes ("o")

**P(A o B) = P(A) + P(B)** (si no pueden pasar a la vez).

**Ejemplo**: en un dado, P(1 o 2) = 1/6 + 1/6 = **1/3**.

## 📐 Sin reemplazo

Si **no devuelves** lo que sacaste, el total baja en la segunda extracción.

**Ejemplo paso a paso**: bolsa con 3 rojas y 2 azules. Sacas 2 sin devolver. ¿P(ambas rojas)?

1. Primera roja: 3/5
2. Quedan 2 rojas de 4: 2/4
3. P = 3/5 × 2/4 = 6/20 = **3/10**

## 📐 Contar casos

- **Principio multiplicativo**: 3 camisas y 4 pantalones = 3 × 4 = **12** combinaciones.
- **Dos dados**: hay 6 × 6 = **36** resultados. Suma 7 sale de 6 formas (1-6, 2-5, 3-4, 4-3, 5-2, 6-1) → P = 6/36 = 1/6.

## 💪 Inténtalo tú

Lanzas dos monedas. ¿Probabilidad de que salga al menos un águila?

<details><summary>Ver solución</summary>

Lo contrario es "dos soles": 1/2 × 1/2 = 1/4. Entonces P = 1 − 1/4 = **3/4**.

</details>
