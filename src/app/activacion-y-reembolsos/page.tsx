import type { Metadata } from "next";
import LegalDocumentShell, {
  type LegalSection,
} from "@/components/LegalDocumentShell";
import { YAPE_CONFIG } from "@/lib/yapeConfig";

export const metadata: Metadata = {
  title: "Activación y Reembolsos — DetallesQR",
  description:
    "Conoce cómo funciona la verificación de pagos por Yape, los tiempos de activación de tu código QR, correcciones y la política de reembolsos de DetallesQR.",
};

const LAST_UPDATED = "6 de diciembre de 2026";

const SECTIONS: LegalSection[] = [
  {
    heading: "1. Pago único mediante Yape",
    paragraphs: [
      `Actualmente los pedidos en DetallesQR se pagan mediante transferencia directa única por Yape en Soles peruanos (S/) al número oficial ${YAPE_CONFIG.phoneDisplay} (titular: ${YAPE_CONFIG.holderName}) o escaneando el código QR oficial de Yape mostrado dentro de la ventana de pago.`,
      "No cobramos comisiones ocultas ni renovaciones automáticas. Antes de transferir, te recomendamos revisar la vista previa completa en el editor (incluyendo nombres, fecha, foto, carta, motivos sorpresa y canción).",
    ],
  },
  {
    heading: "2. Envío y verificación manual del comprobante",
    paragraphs: [
      "Para activar tu código QR debes subir la captura nítida de tu operación de Yape (donde se aprecie claramente el monto exacto, destinatario y fecha/hora) e ingresar tu número de celular.",
      'Mientras revisamos el comprobante, tu pedido permanecerá en estado "Pendiente de aprobación" y el enlace del destinatario permanecerá bloqueado para proteger la plataforma contra comprobantes falsos o errores de transferencia.',
    ],
  },
  {
    heading: "3. Tiempos estimados de activación",
    paragraphs: [
      "Validamos los comprobantes manualmente para garantizar seguridad en cada pedido:",
    ],
    bullets: [
      "Horario habitual de atención (todos los días de 9:00 a. m. a 10:00 p. m., hora de Perú): activación estimada entre 5 y 30 minutos.",
      "Pedidos enviados de madrugada o en días de alta demanda: se activan a primera hora del día siguiente y en un plazo máximo de 24 horas.",
      'Si necesitas prioridad (por ejemplo, vas a entregar el regalo en ese momento), puedes pulsar el botón "Avisar por WhatsApp" justo después de subir tu captura.',
    ],
  },
  {
    heading: "4. Descarga y recuperación de tu Código QR",
    paragraphs: [
      "Si mantienes abierta la ventana de espera, tu pantalla se actualizará automáticamente apenas aprobemos tu Yape, habilitando la descarga de tu Código QR (PNG) y tu Tarjeta Imprimible HD (1080×1350).",
      'Si cerraste la ventana o cambiaste de celular, nunca pierdes tu compra: entra al botón "Recuperar QR" en la barra superior de la web e ingresa tu número de celular junto con el nombre de tu pareja para volver a descargar tu QR y tarjeta HD las veces que necesites.',
    ],
  },
  {
    heading: "5. Comprobantes rechazados o incompletos",
    paragraphs: [
      "Un pedido podrá marcarse como no verificado o rechazado si ocurre cualquiera de los siguientes supuestos:",
    ],
    bullets: [
      "La captura está borrosa, recortada o no corresponde a un abono efectivamente recibido en nuestra cuenta Yape.",
      "El monto transferido es menor al precio publicado de la temática elegida.",
      "Se reutiliza una captura ya empleada para activar otro pedido anterior.",
    ],
  },
  {
    heading: "6. Correcciones posteriores a la activación",
    paragraphs: [
      "Sabemos que a veces se escapa un error al escribir rápido. Si notas un error menor después de activado tu detalle (como una falta ortográfica en un nombre, un ajuste en la fecha o un cambio de enlace musical), escríbenos por WhatsApp dentro de las 24 horas posteriores a la activación y realizaremos 1 corrección gratuita.",
    ],
  },
  {
    heading: "7. Política de reembolsos",
    paragraphs: [
      "Debido a que cada Detalle QR es un producto digital personalizado confeccionado con tus textos y fotografías, una vez verificado el pago y activado el enlace con acceso al código QR no proceden devoluciones por cambio de opinión o desistimiento voluntario.",
      "Sin embargo, en estricto respeto al Código de Protección y Defensa del Consumidor del Perú (Ley N.° 29571), sí realizamos el reembolso del 100% del monto pagado (vía Yape al mismo número del comprador, en un plazo máximo de 48 horas hábiles) en cualquiera de estos casos:",
    ],
    bullets: [
      "Pago duplicado por error comprobable para el mismo detalle.",
      "Transferencia realizada por un pedido que no llegó a activarse por desistimiento previo a la verificación o por un error técnico al subir el detalle.",
      "Falla técnica comprobable imputable a DetallesQR que impida activar o visualizar el detalle dentro del plazo máximo de 24 horas desde la verificación del pago y que no pueda solucionarse.",
    ],
  },
  {
    heading: "8. Solicitud de soporte o reclamos",
    paragraphs: [
      `Para solicitar una verificación urgente, una corrección o un reembolso procedente, contáctanos por WhatsApp al +51 ${YAPE_CONFIG.phoneDisplay} adjuntando tu comprobante de Yape y el código del detalle (/d/...). Responderemos tu solicitud de manera directa y transparente.`,
    ],
  },
];

export default function ActivacionYReembolsosPage() {
  return (
    <LegalDocumentShell
      title="Activación y Reembolsos"
      subtitle="Todo sobre el pago único por Yape, tiempos de verificación manual, recuperación de tu QR, correcciones y política de devoluciones."
      lastUpdated={LAST_UPDATED}
      sections={SECTIONS}
    />
  );
}
