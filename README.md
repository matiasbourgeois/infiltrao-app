# Infiltrao

Juego de rol oculto para jugar en persona, con un solo teléfono que va pasando
de mano en mano. Todos comparten una palabra secreta menos uno: el **Infiltrao**,
que no la conoce y tiene que disimular hasta deducirla.

Hecho en Argentina, con mazos de lunfardo, barrio, Córdoba y cosas que sólo se
entienden acá.

## Cómo se juega

1. Cada jugador mira su carta en privado. Los del Pueblo ven la palabra; el
   Infiltrao ve que le tocó ser Infiltrao.
2. Ronda de pistas: cada uno dice **una sola palabra** relacionada con la clave,
   sin repetir las que ya se dijeron.
3. Se debate y se vota. El votado queda afuera y se revela su rol.
4. Si cae un Infiltrao, tiene una última chance de arriesgar la palabra: si
   acierta, le roba la partida al Pueblo.
5. El Pueblo gana cuando no queda ningún Infiltrao. Los Infiltraos ganan cuando
   igualan en número al Pueblo.

El truco está en la medida de la pista: demasiado obvia le regala la palabra al
Infiltrao, demasiado rara hace que te voten a vos.

## Correrlo

```bash
npm install
npm start          # abre Expo; escaneá el QR con Expo Go
npm run android    # o directo en un emulador
npm run ios
```

## Verificar

```bash
npm run check      # typecheck + lint + tests
npm test           # sólo los tests
npx expo-doctor    # salud del proyecto Expo
```

Todo esto corre en CI en cada push a `main` y en cada pull request.

## Cómo está armado

```
game/engine.ts     Las reglas del juego, como funciones puras y testeadas.
                   El azar entra por un parámetro `rng` inyectable.
store/             Estado con Zustand. El game store orquesta; el engine decide.
app/               Pantallas (expo-router). Ruteo por archivo.
data/decks.ts      Los mazos. Es el activo del proyecto.
components/        UI compartida.
```

La lógica del juego está deliberadamente afuera de React: `game/engine.ts` no
importa nada de la UI ni del store, así que las condiciones de victoria, el
reparto de roles y el sorteo de palabras se pueden testear de verdad.

El cronómetro lo maneja el store contra una hora de fin absoluta, con un único
intervalo a nivel de módulo. Contar ticks desde un componente acumulaba error y
dejaba intervalos vivos al navegar.

## Editar los mazos

Cada palabra es `{ text, family, cluster? }`:

- **`family`** — si es `false`, el Modo Familiar la saca del sorteo.
- **`cluster`** — agrupa palabras que se explican con las mismas pistas.
  "Mentiroso" sirve igual para *Chanta*, *Careta* y *Chamuyero*, así que una
  pista de ese grupo no confirma a nadie ni ayuda a converger: el Infiltrao
  sobrevive sin saber nada. El sorteo saca menos de los grupos grandes.

`data/decks.test.ts` verifica los invariantes: mínimo de palabras por mazo, que
ningún grupo se coma más de la mitad, que el Modo Familiar deje cada mazo
jugable y que nada desborde la carta de rol.

La dificultad mide **qué tan difícil es dar una pista distintiva**, no qué tan
rara es la palabra. Un mazo se vuelve difícil cuando sus palabras se parecen
entre sí, no cuando son obscuras.

## Notas

- **Sin analytics, sin SDKs de terceros, sin cuentas.** Lo que jugás no sale del
  dispositivo: los mazos, los nombres y el marcador viven en el almacenamiento
  local.
- La única conexión saliente es `expo-updates`, que al abrir la app consulta si
  hay una versión nueva. Es lo que permite publicar mazos sin esperar la
  revisión de las tiendas. Si preferís cero red, sacá `expo-updates` de las
  dependencias y el bloque `updates` de `app.json`.
- Los íconos se importan de a uno (ver `metro.config.js`): el barrel de lucide
  metía 1.668 íconos en el bundle para los 33 que se usan.
