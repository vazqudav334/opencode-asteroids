# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Incluye los power-ups **Velocidad**, que duplica el empuje de la nave durante unos segundos, **Disparo triple**, que lanza tres balas en abanico durante unos segundos, y **Escudo**, que protege temporalmente frente a asteroides y la estrella fugaz.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `↓`       | Frenar     |
| `Espacio` | Disparar   |
| `C`       | Cambiar skin de la nave |

## Puntuación

| Asteroide | Puntos |
| --------- | ------ |
| Grande    | 20     |
| Mediano   | 50     |
| Pequeño   | 100    |
| Estrella fugaz | 150 |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Frenado con `↓`: desacelera la nave en sentido contrario a su velocidad (sin invertirla e independiente de la orientación), anula el propulsor mientras se mantiene pulsado y muestra retropropulsores en la proa
- Power-up **Velocidad**: duplica el empuje de la nave durante 5 s
  - Tiene su propio temporizador de aparición: cada 15–25 s aparece flotando en el espacio, con temporizador independiente de los de Disparo triple y Escudo
  - Al destruir asteroides hay una única tirada del 15 % que, si sale, elige al azar entre Velocidad, Disparo triple y Escudo
  - Si se recoge otro mientras está activo, suma 5 s más al tiempo restante
  - El efecto y los ítems en pantalla se pierden al morir o al cambiar de nivel
  - Se indica en el HUD con el tiempo restante y una barra que se acorta según se agota; la nave se dibuja en cian
- Power-up **Disparo triple**: durante 5 s, cada disparo lanza 3 balas en abanico (±12° respecto a la dirección de la nave)
  - Tiene su propio temporizador de aparición, independiente de los de Velocidad y Escudo: cada 15–25 s aparece flotando en el espacio
  - Comparte con Velocidad y Escudo la tirada única del 15 % al destruir asteroides
  - Si se recoge otro mientras está activo, suma 5 s más al tiempo restante
  - El efecto y los ítems en pantalla se pierden al morir o al cambiar de nivel
  - Se indica en el HUD con el tiempo restante y una barra que se acorta según se agota; la nave se dibuja en magenta (tiene prioridad sobre el cian de Velocidad)
  - Puede estar activo a la vez que Velocidad y Escudo: cada efecto tiene su propio tiempo restante
- Power-up **Escudo**: protege a la nave durante 8 s
  - Aparece flotando en el espacio cada 15–25 s, con temporizador independiente de los de Velocidad y Disparo triple, o al destruir asteroides (15 % de probabilidad; el tipo se elige al azar entre Velocidad, Disparo triple y Escudo)
  - Mientras está activo absorbe todos los impactos contra asteroides y la estrella fugaz sin dañar la nave: los asteroides se destruyen o se parten en fragmentos según su tamaño, otorgan sus puntos normales y pueden soltar power-up; la estrella fugaz otorga 150 pts, no se divide y no suelta power-up
  - Si se recoge otro mientras está activo, suma 8 s más al tiempo restante; puede convivir con Velocidad y Disparo triple
  - El efecto y los ítems en pantalla se pierden al morir o al cambiar de nivel
  - Se indica en el HUD con el tiempo restante y una barra verde que se acorta según se agota; la nave queda rodeada por una burbuja verde que parpadea en los últimos 2 s
- Los power-ups mantienen una separación mínima entre sí: no se solapan ni pueden recogerse dos a la vez
- Asteroide especial **estrella fugaz**
  - Aparece periódicamente cada 12–20 s (como máximo una activa a la vez)
  - Se mueve a ~2,5× la velocidad normal, deja estela amarilla/naranja y parpadea en sus últimos 2 s
  - Desaparece sola a los 6 s; mientras siga viva impide completar el nivel
  - Al destruirla otorga 150 puntos, no se divide y no suelta power-up
  - Es peligrosa al colisionar con la nave, igual que un asteroide normal
- Skins de la nave (4, todas disponibles desde el inicio)
  - **Clásica** (blanca), **Caza** (verde), **OVNI** (violeta) y **Estrella** (dorada)
  - Se cambia en partida con `C`, que cicla entre ellas y resalta el nombre en el aviso inferior
  - La elección se guarda en `localStorage` y se recuerda entre sesiones
  - Los iconos de vidas del HUD usan la silueta y el color de la skin activa; con **Velocidad** la nave se dibuja en cian y con **Disparo triple** en magenta (el magenta tiene prioridad si ambos están activos)
