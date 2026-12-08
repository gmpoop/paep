# Cálculo (lo básico)

> En una frase: **la derivada mide qué tan rápido cambia algo** (pendiente), y **la integral mide el área acumulada** bajo una curva.

En la PAEP casi siempre aparece solo la regla básica para derivar potencias y la idea de máximo/mínimo. Con esto basta.

## 📐 Derivada de una potencia

**Si f(x) = a·xⁿ, entonces f′(x) = a·n·xⁿ⁻¹**

En palabras: **baja el exponente multiplicando y réstale 1**.

- La derivada de un número solo (constante) es **0**: algo que no cambia tiene razón de cambio cero.
- La derivada de 5x es **5** (x¹ → 1·x⁰ = 1).

**¿Por qué?** La derivada es la pendiente de la curva en un punto. Por ejemplo, x² crece cada vez más rápido: en x = 1 la pendiente es 2, en x = 3 es 6. Eso es justo 2x.

**Ejemplo paso a paso**: y = 3x² − 2x. ¿Razón de cambio cuando x = 2?

1. Deriva término por término: 3x² → 6x; −2x → −2
2. y′ = 6x − 2
3. Sustituye x = 2: 6(2) − 2 = **10**

**"Razón de cambio"**, **"tasa de cambio"**, **"qué tan rápido cambia"** = derivada.

## 📐 Máximos y mínimos

**El máximo o mínimo está donde la derivada vale 0** (la curva está "plana" en la cima o el fondo).

**Ejemplo paso a paso**: ¿valor máximo de f(x) = −x² + 6x + 1?

1. Deriva: f′(x) = −2x + 6
2. Iguala a 0: −2x + 6 = 0 → x = 3
3. Sustituye en la función original: f(3) = −9 + 18 + 1 = **10**

*Atajo sin derivar* (parábolas ax² + bx + c): el vértice está en **x = −b ÷ 2a**. Aquí −6 ÷ (−2) = 3 ✔

Si a es negativo la parábola abre hacia abajo (tiene máximo); si es positivo, hacia arriba (mínimo).

## 📐 Área bajo una recta (integral básica)

Si la gráfica es una recta, **el área es una figura geométrica**: triángulo o trapecio. No necesitas fórmulas de integrales.

**Ejemplo**: área bajo y = 2x entre x = 0 y x = 3.

1. Es un triángulo: base 3, altura y(3) = 6
2. Área = 3 · 6 ÷ 2 = **9**

Con integral: ∫ 2x dx = x²; evaluado de 0 a 3 → 9 − 0 = 9 ✔

**Regla para integrar potencias**: ∫ xⁿ dx = xⁿ⁺¹ ÷ (n + 1). Es la derivada "al revés": suma 1 al exponente y divide entre el nuevo.

## 💪 Inténtalo tú

El área de un círculo es A = πr². ¿A qué razón cambia el área respecto al radio cuando r = 5?

<details><summary>Ver solución</summary>

A′ = 2πr. Con r = 5: **10π**. (Curiosidad: es el perímetro del círculo.)

</details>
