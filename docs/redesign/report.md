# Cierre del rediseño de library.tetsustudio.com

**El rediseño "Abanico" está terminado en la rama local `feat/redesign`.** La última crítica dio 9, 10 y 10, sin nada que bloquee.
No se hizo push, merge ni deploy.

Capturas de antes y después, en celular y escritorio: [report.html](report.html). Las imágenes están solo en esta máquina, no en git.

> **Atención:** `.github/workflows/deploy-site.yml` publica el sitio en producción con cada push a `main`. Mergear es publicar.

## Qué mirar antes de mergear

1. **El sitio en tu celular.** Todo se probó en Chrome con celulares emulados. Nadie lo abrió en un teléfono real, en otro navegador ni con lector de pantalla.
2. **La demo de App shell en el celular.** Arriba conviven dos filas, `Shell` y `Style`, sin título visible, y "dock" aparece en las dos. Es lo más fácil de confundir.
3. **Los textos nuevos en inglés:** para qué sirve cada componente, sus otros nombres ("modal" encuentra `dialog`), y "There is no page here." Están en `apps/site/src/lib/parts.ts` y `apps/site/src/app/not-found.tsx`.
4. **Los paquetes `feedback-widget` y `wiki`.** Ahora el sitio muestra su `npm install`. No se consultó si están publicados en npm.
5. **Los dos arreglos del cierre** (98dfca2 y 981a1f1). Son posteriores a la crítica: pasaron todos los chequeos, pero ningún crítico los volvió a puntuar.

## Qué cambió

- **La estructura.** Una página larga pasó a ser un muestrario: una tapa, 23 tiras (una por estilo), una contratapa y una hoja abierta en el centro.
- **Cambiar de estilo** es apretar una tira. El componente queda quieto y el estilo pasa por debajo. Antes era una lista desplegable que se perdía al bajar.
- **Encontrar un componente.** Los nombres están siempre a mano y se buscan también por otros nombres. Antes no había índice ni buscador.
- **Cada componente tiene su vista** en `/#calendar`, con lo que necesita, el comando entero y un botón grande para copiarlo.
- **Start, App shell y Packages** tienen su propia página, y una dirección que no existe abre una pantalla del sitio con salida.
- **La demo de App shell** muestra las siete estructuras con contenido de ejemplo.
- **La primera visita abre en claro**, como pediste. Quien ya eligió conserva lo suyo.

**El costo:** copiar un componente y armar una app nueva llevan uno o dos toques más que antes, a cambio de no recorrer pantallas enteras.

**Lo que no cambió:** las direcciones, los 33 comandos anteriores, `/r/*`, `/themes/*`, `packages/`, `apps/site/registry` y las dependencias. El nombre sigue igual.
El sitio no tenía logo y no se dibujó ninguno.

También se escribió [DESIGN.md](../../DESIGN.md), que el repo no tenía, y se actualizó el [README](../../README.md).

## Puntaje de los críticos

Ronda 1, la única, sobre el commit 5119c5a.

| Crítico | Puntaje | Bloqueantes | Mayores |
|---|---|---|---|
| Fidelidad al diseño aprobado | 9 | 0 | 1, arreglado en el cierre |
| Uso y accesibilidad | 10 | 0 | 0 |
| Regresiones | 10 | 0 | 0 |

## Chequeos finales

Sobre el código de 981a1f1, que es el último con cambios en la aplicación.

| Chequeo | Resultado |
|---|---|
| `npm run typecheck`, todo el repo | Pasa |
| `npm run build`, todo el repo | Pasa |
| `npm test`, todo el repo | Pasa: sitio 38, tokens 15, data-grid 48, editor 53, feedback-widget 33, reader 354, wiki 33 |
| `npm run test:browser`, versión de producción en Chrome | 143 de 143 |
| Lint | No se corrió: el repo no tiene |

La primera corrida del cierre en el navegador falló en 1 de 140. No era una falla del chequeo sino un error real (R2, abajo). Se arregló y se corrió todo otra vez.

**Peso y velocidad**, primera visita en un celular con red lenta:

| Página | Antes | Ahora |
|---|---|---|
| `/` | 702 KB, 1,04 s | 655 KB, 0,96 s |
| `/app-shell` | 610 KB, 0,93 s | 572 KB, 0,78 s |

Los pedidos subieron de 23 a 41 y de 21 a 41, por las 20 fuentes chicas de las tiras.

## Defectos

### Arreglados

Los primeros once no dependen del rediseño y tienen su propio commit. Se reprodujeron todos: no hay ninguno "no reproducido".

| Id | Defecto | Commit |
|---|---|---|
| F1 | Nueve estilos pedían un `/themes/<id>.css` que no existe | 6871caa |
| F2 | `vidrio` no cargaba sus fuentes. `riel` tampoco, y otros siete mostraban una negrita falsa | 71a9b33 |
| F3 | Decía "14 styles" y son 23 | 2087f74 |
| F4 | La demo prometía que un estilo cambia la estructura | b3b4804 |
| F5 | El título de la demo era "home", la ruta sin formato | 8be63c9 |
| F6 | Con el almacenamiento del navegador bloqueado, la página entera daba error | c837729 |
| F7 | Cada visita pedía un `/favicon.ico` que no existe | a4c936c |
| F8 | Components medía 628 px en un celular de 390 | a88de9b |
| F9 | Si fallaba la copia no avisaba | 3d32d34 |
| F10 | Faltaban cinco componentes | 154fb62 |
| F11 | Faltaban dos paquetes | eb61282 |
| F12 | El selector de estilo se perdía al bajar y mostraba solo nombres | 836f72d |
| F13 | La página no marcaba su contenido principal para lectores de pantalla | 836f72d |
| F14 | No había índice ni buscador | 9464a8c |
| F15 | 23 de 33 comandos se cortaban antes del nombre | 9464a8c, 87b6237 |
| F16 | Botones de copiar de 16 px, que no decían qué copiaban | 9464a8c, 87b6237 |
| F17 | La página de error era la de Next.js, sin salida | 87b6237 |
| F18 | Los links del pie parecían texto común | 87b6237 |
| F19 | La demo de App shell estaba vacía | b159d37 |
| F20 | En el celular, "Acme" se cortaba a "Ac..." | b159d37 |

**Dos errores del propio rediseño**, encontrados y arreglados en el cierre, cada uno con un chequeo que antes fallaba:

| Id | Error | Commit |
|---|---|---|
| R1 | En un celular, elegir `escritorio` corría el componente 15 px. Lo marcó el crítico de fidelidad. También pasaba con `consola` en 375 px | 98dfca2 |
| R2 | Un link apretado antes de que la página terminara de cargar cambiaba la dirección, pero no la pantalla | 981a1f1 |

### Pendientes: viven en `packages/` o `registry/`

Este trabajo no podía tocarlos, porque los usan otras apps.

| Defecto | Dónde |
|---|---|
| El texto del botón destructivo no llega a 4,5:1 en 21 de 23 estilos en claro y 6 en oscuro. El peor es `escritorio` claro, 1,05:1 | tokens |
| Calendario: los días de otros meses no llegan en ningún estilo. La fecha de hoy no llega en 11 en claro y 3 en oscuro | registry y tokens |
| Texto secundario con poco contraste: `brasa`, `chicle`, `laca` y `plano` en claro; `chicle`, `musgo` y `origami` en oscuro | tokens |
| `skeleton` y `skeleton-text` casi no se ven en `tetsu`. Los bordes de ese estilo tienen 1,38:1 | tokens |
| `musgo` y `papel` piden sus fuentes hasta peso 500 y el sitio usa 600 | `packages/tokens/themes` |
| El mes del calendario es un título `h2` en cualquier lugar donde se use | `registry/ui/calendar.tsx` |
| El botón de menú de App shell mide 36 px en el celular; el mínimo buscado es 44 | `registry/blocks/app-shell` |
| En la demo, elegir `recto`, `consola` o `escritorio` corre la banda entre 3,5 y 7 px | `registry/blocks/app-shell` |

Los contrastes se calcularon en el prototipo con los valores reales de los tokens.

### Abiertos en el sitio, todos menores

Ninguno bajó el puntaje. Quedan como están, salvo que digas otra cosa.

1. En `escritorio`, la punta de la tilde de la tira elegida queda 3 px debajo de la franja de color.
2. Las filas `Shell` y `Style` de la demo no tienen título visible.
3. En el celular, App shell y Packages están dentro de `Find a component` o al final de las tiras.
4. En el celular, `All parts` está solo dentro del buscador. La otra vuelta es el nombre del sitio, que no parece un link.
5. En una laptop, los nombres ocupan un tercio del alto y se ven dos componentes y medio a la vez. Es lo aprobado.
6. Con el teclado, los 29 nombres vienen antes que las demos: la primera es la parada 37.
7. Los comandos largos se parten dentro del nombre del archivo. Lo copiado es correcto.
8. Sin JavaScript, los comandos de los componentes no se ven; quedan los nombres y los links a `/r/`. Antes se veían.
9. Al imprimir `/` sale una sola hoja; antes eran cinco.
10. En la demo, cambiar a algunas estructuras vuelve el contenido arriba de todo.
11. `/favicon.ico` da 404 si alguien lo abre a mano. Ya no lo pide ninguna página.

## Pruebas que cambiaron

No se borró ni se aflojó ninguna. `test/registry.test.mjs`, la única que existía, no se tocó. Las rutas son de `apps/site/test/`.

| Archivo | Qué es |
|---|---|
| `styles`, `pages`, `parts` y `strips` (`.test.mjs`) | Nuevas: 26 pruebas |
| `browser/home`, `frame`, `parts`, `covers` y `shell` (`.test.mjs`) | Nuevos: 143 chequeos en Chrome. Se corren a mano, no en CI |

Estas se escribieron en la rama y después se ajustaron, porque el diseño aprobado movió lo que buscaban:

- `browser/home`: el chequeo de `tooltip` empieza desde la hoja, porque el texto pasó abajo de la demo. Los paquetes se buscan en `/#packages`.
- `styles`: la primera visita es clara. La lectura de lo guardado se prueba en el script que corre antes de pintar.
- `browser/frame`: en `/app-shell` aprieta botones en lugar de dos listas.
- `browser/home`: espera a que un aviso deje de moverse antes de medirlo. Comprueba lo mismo.

## Commits

19 commits de código y pruebas, uno con los documentos del plan y el de este cierre. Los once primeros (`fix:`) se pueden publicar solos, sin el rediseño.
