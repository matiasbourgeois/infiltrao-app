# Infiltrao

Juego de rol oculto para jugar en persona, con un solo teléfono que va pasando
de mano en mano. Todos comparten una palabra secreta menos uno: el **Infiltrao**,
que no la conoce y tiene que disimular hasta deducirla.

Hecho en Argentina, con mazos de lunfardo, barrio, Córdoba y cosas que sólo se
entienden acá.

## Cómo se juega

1. Cada jugador mira su carta en privado. Los del Pueblo ven la palabra; el
   Infiltrao ve que le tocó ser el Infiltrao.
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
ui/                Los componentes de la interfaz.
theme/tokens.ts    Color, espacio, tipografía, elevación y motion.
data/decks.ts      Los mazos. Es el activo del proyecto.
```

La lógica del juego está deliberadamente afuera de React: `game/engine.ts` no
importa nada de la UI ni del store, así que las condiciones de victoria, el
reparto de roles y el sorteo de palabras se pueden testear de verdad.

El cronómetro lo maneja el store contra una hora de fin absoluta, con un único
intervalo a nivel de módulo. Contar ticks desde un componente acumulaba error y
dejaba intervalos vivos al navegar.

## El diseño

La app es oscura porque el juego se juega de noche alrededor de una mesa: un
fondo claro encandila en penumbra. Todo sale de ahí — negro con un dejo de
índigo, superficies de vidrio translúcido, y un violeta luminoso como único
acento.

Los estilos son `StyleSheet` con tokens, no clases de utilidad. La versión
anterior usaba NativeWind, y ahí un `className` sobre un componente que la
librería no registra se descarta en silencio: así fue como la app terminó rota
en iOS sin que nada avisara. Con `StyleSheet`, un estilo mal puesto es un error
de tipos.

La tipografía es **Archivo**, de Omnibus-Type, una fundición argentina. Está
dibujada pensando en el español, que importa en una app llena de PALABRAS EN
MAYÚSCULA: los acentos de las mayúsculas no se salen de la caja. Ojo con el
interlineado — la caja de línea de Archivo Black mide 1,088em, así que cualquier
tamaño nuevo necesita `lineHeight >= 1.10 * fontSize` o Android corta las tildes.

Los diálogos son propios, no `Alert.alert`. El cuadro nativo de Android aparece
blanco, con la tipografía del sistema, en el medio de una app oscura — y sale
justo en los momentos que más importan. Una regla de ESLint prohíbe importar
`Alert` y `ToastAndroid`: buscarlos a mano ya falló una vez.

## El secreto

Todo el juego pasa en un solo teléfono que va girando por la mesa, así que la
app es la única que puede cuidar lo que no tiene que verse.

- **El orden en que se lee el rol se sortea.** Si siguiera la lista de nombres,
  el primero en leer sería siempre el primero que se anotó.
- **La carta se destapa con un solo toque.** El traspaso lo cierra el jugador
  anterior cuando toca "pasar el celu"; pedir además un "soy yo" era pedir lo
  mismo dos veces.
- **Si la app pasa a segundo plano con la carta destapada, se vuelve a tapar.**
  Se bloquea la pantalla sola todo el tiempo, y al volver el rol quedaba a la
  vista de quien agarrara el teléfono. Retrocede un solo paso, no más.
- **Las dos cartas son idénticas en color, forma, ícono y masa de texto.** Desde
  el otro lado de la mesa no se lee el texto, se lee la forma. Lo único que
  cambia es el panel del medio: la palabra, o "SOS EL INFILTRAO".
- **Con la carta tapada, el rol no está montado.** Las dos caras conviven para
  poder girar, pero una cara invisible la lee igual un lector de pantalla.

`ui/RevealCard.tsx` es donde vive todo eso, y es también donde se gasta casi
todo el presupuesto de efectos del juego: el lector de huella late, barre y hace
ping mientras espera, y al desbloquearse la carta gira sobre su eje con un
destello que la cruza. Es el momento que hay que hacer sentir; el resto de la
app es deliberadamente quieta.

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
  metía 1.668 íconos en el bundle para las pocas decenas que se usan.
