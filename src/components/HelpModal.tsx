"use client";

import { GameDialog } from "./GameDialog";
import { IconSprite } from "./PixelSprite";

const CARE = [
  { icon: "meal", title: "Comida y Snack", text: "La Comida llena más. El Snack alegra, pero cuenta como capricho. Muy triste rechaza la Comida: anímala antes." },
  { icon: "soap", title: "Limpiar", text: "Recoge las cacas y sube la higiene. Si se acumulan cuatro, enferma." },
  { icon: "ball", title: "Jugar", text: "Los minijuegos dan felicidad y experiencia. Alegre, también se recupera antes." },
  { icon: "moon", title: "Siesta", text: "Recupera energía. De noche duerme sola, según tu horario en Ajustes. Si se agota, se duerme donde esté." },
  { icon: "medicine", title: "Curar", text: "Úsalo en cuanto enferme: enferma pierde salud. Cuánto aguanta depende de su edad y de la dificultad que elijas en Ajustes." },
] as const;

export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <GameDialog title="Cómo se juega" onClose={onClose}>
      <div className="space-y-5 text-sm font-semibold">
        <section>
          <h3 className="font-extrabold text-base mb-2">Cuidarla</h3>
          <p className="mb-3">
            Las barras llenas son buenas. Cuando algo baja demasiado, tu mascota pone mala cara y te
            dice qué necesita.
          </p>
          <ul className="space-y-2.5">
            {CARE.map((c) => (
              <li key={c.title} className="flex items-start gap-3">
                <IconSprite name={c.icon} size={32} className="shrink-0" />
                <p>
                  <strong className="font-extrabold">{c.title}.</strong> {c.text}
                </p>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3 className="font-extrabold text-base mb-2">Evolucionar</h3>
          <p>
            Crece con el tiempo y la experiencia. En qué se convierte depende de lo bien que la
            cuides en cada etapa y de si juega mucho, come muchos snacks o lleva una vida
            equilibrada. Las pistas están en el Bestiario.
          </p>
        </section>
        <section>
          <h3 className="font-extrabold text-base mb-2">Si no puedes atenderla</h3>
          <p>Déjala en la Guardería: el tiempo se detiene hasta que vuelvas.</p>
        </section>
        <section>
          <h3 className="font-extrabold text-base mb-2">Su mundo</h3>
          <p>
            Arrastra para girar la isla. Toca a tu mascota para mimarla, el suelo para que vaya hasta
            allí y las cacas para limpiarlas. Con Viajar cambias de isla: cada una tiene su tiempo,
            su minijuego y sitio para tres muebles. En el teclado, las teclas del 1 al 6 son los
            cuidados de la barra.
          </p>
        </section>
        <section>
          <h3 className="font-extrabold text-base mb-2">Carácter y vínculo</h3>
          <p>
            Cada mascota tiene un carácter que cambia sus necesidades, una comida favorita, otra que
            rechaza y una isla preferida. Se descubren jugando y quedan en su ficha: toca su nombre.
            El vínculo crece un poco cada día con mimos, juegos y misiones.
          </p>
        </section>
        <section>
          <h3 className="font-extrabold text-base mb-2">Trucos, voz y movimiento</h3>
          <p>
            En Trucos puedes enseñarle a saludar, girar y cantar. Cada práctica gasta energía, y según
            su carácter uno le sale enseguida y otro le cuesta. Ahí mismo puedes encender el micrófono
            o el sensor del móvil para que responda a tu voz, a dos palmadas o a que lo muevas.
          </p>
        </section>
        <section>
          <h3 className="font-extrabold text-base mb-2">La casa</h3>
          <p>
            Entra desde Viajar. Tiene pared, suelo, alfombra, cinco sitios para muebles y dos cuadros,
            y es la misma para todas tus mascotas.
          </p>
        </section>
        <section>
          <h3 className="font-extrabold text-base mb-2">Huevos y graduación</h3>
          <p>
            Una adulta feliz, sana y con buen vínculo puede poner hasta dos huevos. Recógelos: la cría
            hereda la familia, un gusto y a veces un color raro. Si muere antes, el huevo del nido se
            pierde. Tras varios días de buena vida adulta podrás graduarla cuando tú quieras, y se
            mudará al Santuario.
          </p>
        </section>
        <section>
          <h3 className="font-extrabold text-base mb-2">Expediciones</h3>
          <p>
            Desde el Santuario puedes mandar a dos graduadas de viaje a la vez. Vuelven en unas horas con
            materiales para hacer recuerdos, a veces una postal y, muy rara vez, un huevo. Cuanto más lejos
            van, más tardan y más suerte pueden tener. Su carácter y su nivel también cuentan.
          </p>
        </section>
        <section>
          <h3 className="font-extrabold text-base mb-2">El diario y las visitas</h3>
          <p>
            Cada noche tu mascota escribe lo que ha hecho, y al día siguiente lo lees. Cambia de voz según
            crece. Si visitas la isla de un amigo con tu sesión iniciada, viene contigo, juega con la suya y
            puedes dejar un mensaje.
          </p>
        </section>
        <section>
          <h3 className="font-extrabold text-base mb-2">Monedas</h3>
          <p>
            Se ganan con minijuegos, misiones y logros, y se gastan en la tienda de la mochila. Las
            monedas, los objetos y los huevos guardados son tuyos aunque cambies de mascota.
          </p>
        </section>
      </div>
    </GameDialog>
  );
}
