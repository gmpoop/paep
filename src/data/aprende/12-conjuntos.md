# Conjuntos

> En una frase: **un conjunto es una colección de cosas**, y los problemas suelen preguntar cuántos hay en uno, en otro, en ambos o en ninguno.

## 🧠 Vocabulario

| Símbolo | Significa | Piensa en… |
|---|---|---|
| A ∪ B | **unión**: está en A **o** en B (o en ambos) | juntar todo |
| A ∩ B | **intersección**: está en A **y** en B | lo que comparten |
| A' | **complemento**: lo que **no** está en A | el resto del universo |
| U | **universo**: todos los elementos posibles | el total |

## 📐 La fórmula de la unión

**n(A ∪ B) = n(A) + n(B) − n(A ∩ B)**

**¿Por qué se resta?** Los que están en ambos grupos los contaste dos veces: una en A y otra en B. Restas una vez para no contarlos doble.

**Ejemplo paso a paso**: de 60 personas, a 40 les gusta el café, a 30 el té y a 15 ambos. ¿A cuántas no les gusta ninguno?

1. Les gusta al menos uno: 40 + 30 − 15 = 55
2. Ninguno: 60 − 55 = **5**

## 📐 Diagrama de Venn (el método visual)

Dibuja dos círculos que se cruzan y **llena siempre desde el centro hacia afuera**:

1. Centro (ambos): 15
2. Solo café: 40 − 15 = 25
3. Solo té: 30 − 15 = 15
4. Fuera de los círculos: 60 − (25 + 15 + 15) = **5**

## 📐 Complemento

**n(A') = n(U) − n(A)**

**Ejemplo**: U = {1, 2, …, 9} y A = {1, 3, 5, 7, 9}. A' = {2, 4, 6, 8} → **4 elementos** (9 − 5 = 4).

## 📐 Con listas

**Ejemplo**: A = {2, 4, 6, 8} y B = {2, 3, 5, 7}.
- A ∩ B = {2} (el único que está en las dos)
- A ∪ B = {2, 3, 4, 5, 6, 7, 8} → **7 elementos** (4 + 4 − 1 = 7)

## 💪 Inténtalo tú

En un salón de 35 alumnos, 20 juegan futbol, 18 basquetbol y 7 ninguno. ¿Cuántos juegan ambos?

<details><summary>Ver solución</summary>

Juegan al menos uno: 35 − 7 = 28. Entonces 28 = 20 + 18 − ambos → ambos = 38 − 28 = **10**.

</details>
