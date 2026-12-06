import type { Metadata } from "next";
import LegalDocumentShell, {
  type LegalSection,
} from "@/components/LegalDocumentShell";
import { YAPE_CONFIG } from "@/lib/yapeConfig";

export const metadata: Metadata = {
  title: "Términos y Condiciones — DetallesQR",
  description:
    "Términos y condiciones de uso de DetallesQR en Perú para la creación, pago por Yape, activación y uso de micro-detalles digitales con código QR.",
};

const LAST_UPDATED = "6 de diciembre de 2026";

const SECTIONS: LegalSection[] = [
  {
    heading: "1. Identificación del titular y aceptación",
    paragraphs: [
      `El presente documento regula el acceso y uso de la plataforma web DetallesQR, operada desde la República del Perú por ${YAPE_CONFIG.holderName} (en adelante, "DetallesQR").`,
      "Al navegar en el sitio, personalizar un micro-detalle digital o enviar un comprobante de pago por Yape, aceptas de forma expresa estos Términos y Condiciones, así como nuestra Política de Privacidad y nuestra Política de Activación y Reembolsos.",
    ],
  },
  {
    heading: "2. Descripción del servicio",
    paragraphs: [
      "DetallesQR ofrece la creación de micro-detalles digitales personalizados (tarjetas interactivas con pantalla de apertura, contador de tiempo juntos, carta/dedicatoria, galería de hasta 3 fotografías, 3 motivos sorpresa y acompañamiento musical), accesibles mediante un enlace único (/d/...) y un código QR descargable en formato imagen (PNG) y tarjeta imprimible en alta definición.",
      "El producto entregado es 100% digital. DetallesQR no incluye impresión física ni envío por mensajería salvo acuerdo expreso distinto.",
    ],
  },
  {
    heading: "3. Requisitos de edad y proceso de compra",
    paragraphs: [
      "Para solicitar la activación de un detalle y realizar pagos mediante Yape debes ser mayor de 18 años o contar con autorización de tu padre, madre o tutor legal.",
      "El precio de cada temática se muestra de forma transparente en Soles peruanos (S/) antes de confirmar el envío del comprobante. El pago es único por cada detalle creado; no existen suscripciones ni cobros recurrentes.",
    ],
  },
  {
    heading: "4. Contenido proporcionado por el usuario",
    paragraphs: [
      "El cliente es el único responsable de los textos, nombres, dedicatorias, motivos sorpresa, fotografías y enlaces musicales que ingresa en la plataforma, y declara contar con los derechos o permisos necesarios sobre las imágenes que sube.",
      "Queda estrictamente prohibido utilizar DetallesQR para publicar o compartir:",
    ],
    bullets: [
      "Contenido ilegal, difamatorio, amenazante, discriminatorio, de acoso o que vulnere la intimidad de terceros.",
      "Material sexual explícito, violencia gráfica o fotografías de menores de edad sin autorización de sus padres o tutores.",
      "Enlaces maliciosos, spam, suplantación de identidad o comprobantes de pago falsificados o manipulados.",
    ],
  },
  {
    heading: "5. Moderación, disponibilidad del enlace y código QR",
    paragraphs: [
      "DetallesQR se reserva el derecho de rechazar, desactivar o eliminar sin derecho a reembolso cualquier detalle que incumpla las reglas de contenido anteriores o cuya transacción resulte fraudulenta.",
      "Una vez activado el detalle, el enlace permanecerá disponible en línea mientras el servicio esté operativo. Aunque trabajamos para mantener disponibilidad continua, no garantizamos un funcionamiento ininterrumpido ante fallas de red, mantenimiento programado o incidentes de proveedores externos de infraestructura. Recomendamos descargar y conservar tu Tarjeta QR HD y verificar tu enlace antes de imprimirlo.",
    ],
  },
  {
    heading: "6. Aparición en el Mapa de Parejas",
    paragraphs: [
      'Los detalles aprobados pueden reflejarse como un nodo luminoso en la sección pública "Mapa de Parejas", mostrando únicamente los nombres o alias ingresados, temática elegida, fecha de inicio y ciudad aproximada. Nunca se muestran fotografías, dedicatorias, motivos sorpresa, número de celular ni comprobantes de pago.',
      "Si prefieres que tu detalle no aparezca en el Mapa de Parejas, puedes solicitar su retiro gratuito en cualquier momento escribiéndonos por WhatsApp.",
    ],
  },
  {
    heading: "7. Música y servicios de terceros",
    paragraphs: [
      "La reproducción musical en las tarjetas funciona mediante enlaces proporcionados por el usuario y vistas previas o reproductores de servicios externos (como YouTube, Spotify o iTunes/Apple). DetallesQR no aloja archivos musicales protegidos por derechos de autor.",
      "La disponibilidad continua de una canción específica o las restricciones de reproducción automática en ciertos navegadores o teléfonos móviles dependen de las políticas de dichos terceros y del dispositivo del destinatario.",
    ],
  },
  {
    heading: "8. Propiedad intelectual y descargo de marcas de terceros",
    paragraphs: [
      "El código fuente, diseño de interfaz, estructura visual, animaciones y marca DetallesQR son propiedad de su titular y no pueden copiarse ni revenderse comercialmente sin autorización.",
      "DetallesQR es una plataforma creativa independiente y no está afiliada, asociada, autorizada ni patrocinada por Mattel Inc. (Hot Wheels), Banco de Crédito del Perú (Yape), Spotify AB, Google LLC (YouTube) ni Apple Inc. Cualquier referencia a estilos visuales o plataformas de terceros es meramente descriptiva.",
    ],
  },
  {
    heading: "9. Limitación de responsabilidad",
    paragraphs: [
      "DetallesQR brinda la plataforma conforme a su diseño publicado y responde por la correcta activación del producto digital contratado según la normativa peruana vigente. No asumimos responsabilidad por errores tipográficos ingresados por el cliente en nombres, fechas o textos, ni por pérdidas derivadas de la impresión física realizada por cuenta del usuario antes de verificar la vista final del detalle.",
    ],
  },
  {
    heading: "10. Modificaciones, reclamos y ley aplicable",
    paragraphs: [
      "Podemos actualizar estos Términos y Condiciones para reflejar mejoras técnicas o requisitos legales. La versión vigente estará siempre publicada en esta página con su fecha de última actualización.",
      `Estos términos se rigen por las leyes de la República del Perú, incluyendo el Código de Protección y Defensa del Consumidor (Ley N.° 29571). Para cualquier consulta, reclamo o solicitud de soporte puedes contactarnos por WhatsApp al +51 ${YAPE_CONFIG.phoneDisplay}.`,
    ],
  },
];

export default function TerminosYCondicionesPage() {
  return (
    <LegalDocumentShell
      title="Términos y Condiciones"
      subtitle="Condiciones generales que regulan el uso de DetallesQR, la creación de detalles digitales personalizados y el proceso de activación."
      lastUpdated={LAST_UPDATED}
      sections={SECTIONS}
    />
  );
}
