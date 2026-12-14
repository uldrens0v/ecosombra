# EcoSombra Madrid

[Abre el mapa de EcoSombra](https://ecosombra.sovernstudio.dev/) para buscar sombra, agua y lugares frescos en el centro de Madrid. Puedes usarlo sin crear una cuenta.

Si tu navegador bloquea el mapa o la ubicación, [abre el sitio original](https://ecosombra-madrid.danimegaguay2.chatgpt.site/) directamente.

## Primera visita

Pulsa **Empezar** para practicar con los controles del mapa o **Saltar** para explorar por tu cuenta. El botón **?** abre la guía en cualquier momento.

En **Misiones**, pulsa **¿Cómo se hace una misión?** para practicar solo esa parte. Toca una tarjeta para leer sus instrucciones. En la guía, «Siguiente» permite avanzar sin guardar una fuente. Si tocas el marcador, se guarda de verdad y la primera vez sumas 50 puntos.

El navegador recuerda las últimas 32 redes en las que has terminado o saltado el recorrido. Cuando el alojamiento facilita la IP, la aplicación calcula una firma con una clave aleatoria de tu navegador. No guarda la IP en su base de datos. Si el alojamiento no facilita la IP, la guía recuerda la visita por navegador. El progreso de una guía en curso dura lo que dure la sesión en esa pestaña.

## Cómo funciona

1. **Explora el mapa.** Elige una fecha y una hora para ver dónde se proyecta la sombra de los edificios. Filtra por fuentes, parques o refugios.
2. **Calcula una ruta.** Busca dos calles o lugares, o toca el mapa para elegirlos. Compara el camino más corto con el que prioriza la sombra.
3. **Comparte un aviso.** Selecciona un lugar, indica su estado y añade un comentario o hasta dos fotos. También puedes completar misiones y consultar el ranking de demostración.

La aplicación estima las sombras con la posición del sol y las alturas de los edificios. No tiene en cuenta árboles ni nubes. Los avisos son vecinales y conviene comprobar los accesos y el estado de las fuentes.

## Ejecutar en local

Necesitas Node.js 24, npm y Bash. Desde la carpeta del proyecto, ejecuta

```bash
npm run build
npm run dev
```

Abre [localhost:5173](http://localhost:5173). No hace falta instalar dependencias. El servidor local guarda los avisos y las fotos en memoria y los pierde al reiniciarse. Si modificas la aplicación, vuelve a compilar y reinicia el servidor.

El mapa utiliza datos de [OpenStreetMap](https://www.openstreetmap.org/copyright) y [OpenFreeMap](https://openfreemap.org/). La previsión meteorológica procede de [Open-Meteo](https://open-meteo.com/).
