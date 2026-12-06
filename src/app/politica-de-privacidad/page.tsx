import type { Metadata } from "next";
import LegalDocumentShell, {
  type LegalSection,
} from "@/components/LegalDocumentShell";
import { YAPE_CONFIG } from "@/lib/yapeConfig";

export const metadata: Metadata = {
  title: "Política de Privacidad — DetallesQR",
  description:
    "Política de Privacidad de DetallesQR conforme a la Ley N.° 29733 (Ley de Protección de Datos Personales del Perú).",
};

const LAST_UPDATED = "6 de diciembre de 2026";

const SECTIONS: LegalSection[] = [
  {
    heading: "1. Compromiso y marco legal (Perú)",
    paragraphs: [
      `En DetallesQR (operado por ${YAPE_CONFIG.holderName}) valoramos la privacidad de tus recuerdos y datos personales. El tratamiento de la información recopilada en esta web se realiza en concordancia con la Ley N.° 29733 (Ley de Protección de Datos Personales del Perú) y su Reglamento.`,
    ],
  },
  {
    heading: "2. Datos que recopilamos",
    paragraphs: [
      "Solo solicitamos y almacenamos los datos estrictamente necesarios para crear, verificar y mantener activo tu detalle digital:",
    ],
    bullets: [
      "Datos del detalle: nombre o alias del remitente y destinatario, temática elegida, fecha especial, dedicatoria/carta, hasta 3 motivos sorpresa opcionales, ciudad/ubicación ingresada o aproximada y enlace de canción (YouTube o Spotify).",
      "Contenido multimedia: entre 1 y 3 fotografías que decides subir voluntariamente para ilustrar tu tarjeta y sección de recuerdos.",
      "Datos de verificación y recuperación: tu número de celular (usado para validar tu pedido, avisarte por WhatsApp si lo solicitas y permitirte recuperar tu código QR) y la captura de pantalla del comprobante de pago por Yape.",
    ],
  },
  {
    heading: "3. Finalidad del tratamiento de datos",
    paragraphs: ["Utilizamos tus datos exclusivamente para:"],
    bullets: [
      "Generar y alojar tu página personalizada (/d/...) y su código QR escaneable.",
      "Verificar manualmente el pago realizado por Yape y evitar fraudes o duplicados.",
      'Permitirte recuperar tu código QR y tarjeta imprimible HD en la sección "Recuperar QR" usando tu celular y el nombre del destinatario.',
      "Brindarte soporte por WhatsApp ante consultas, correcciones o solicitudes de eliminación.",
    ],
  },
  {
    heading: "4. Protección de datos sensibles y acceso al enlace",
    paragraphs: [
      "Tu número de celular y tu captura de comprobante de pago se almacenan en servidores protegidos con acceso restringido (políticas de seguridad cerradas al navegador). Nunca se muestran en la tarjeta final, nunca se publican y jamás se venden ni ceden a terceros con fines comerciales o publicitarios.",
      "El enlace único del detalle (/d/...) y su código QR están diseñados para ser compartidos con tu persona especial: cualquier persona que posea ese enlace exacto o escanee el código QR podrá ver el detalle una vez que haya sido aprobado. Antes de la aprobación, el contenido permanece bloqueado.",
    ],
  },
  {
    heading: "5. Mapa de Parejas y visibilidad pública",
    paragraphs: [
      'En la vista "Mapa de Parejas" únicamente se muestran los nombres/alias, temática, fecha de inicio y ciudad de los pedidos aprobados. En ningún caso se publican fotografías, mensajes personales, motivos sorpresa, enlaces directos al detalle, teléfonos ni comprobantes.',
      "Puedes solicitar en cualquier momento que retiremos tu pareja del Mapa de Parejas o eliminemos completamente tu detalle sin costo alguno.",
    ],
  },
  {
    heading: "6. Almacenamiento local (localStorage) y servicios de terceros",
    paragraphs: [
      "DetallesQR no utiliza cookies publicitarias invasivas. Utilizamos almacenamiento local del navegador (localStorage) únicamente para guardar una referencia rápida de tu último detalle creado en ese mismo dispositivo y facilitar la recuperación de tu QR.",
      "Para operar técnicamente la plataforma nos apoyamos en proveedores tecnológicos reconocidos:",
    ],
    bullets: [
      "Vercel: alojamiento de la aplicación web y entrega segura mediante HTTPS.",
      "Supabase: almacenamiento cifrado en tránsito de la base de datos y fotografías subidas.",
      "Servicios externos consultados al personalizar o reproducir: detección aproximada de ciudad (BigDataCloud, solo para sugerir tu ciudad en el editor) y metadatos/vistas previas musicales (YouTube/Spotify oEmbed y Apple iTunes Search).",
    ],
  },
  {
    heading: "7. Seguridad y plazo de conservación",
    paragraphs: [
      "Aplicamos medidas técnicas razonables para resguardar tu información, incluyendo conexiones cifradas HTTPS, separación entre rutas públicas y administrativas, y acceso exclusivo desde servidor a los datos de pedidos y comprobantes.",
      "Conservamos los datos del detalle mientras el enlace permanezca activo para que tu código QR siga funcionando, salvo que solicites su eliminación anticipada. Los comprobantes de pago se conservan únicamente el tiempo necesario para control administrativo, atención de reclamos y prevención de fraudes.",
    ],
  },
  {
    heading:
      "8. Tus derechos ARCO (Acceso, Rectificación, Cancelación y Oposición)",
    paragraphs: [
      "Conforme a la Ley N.° 29733, tienes derecho en todo momento a:",
    ],
    bullets: [
      "Acceder a los datos asociados a tu pedido.",
      "Rectificar datos inexactos o solicitar correcciones.",
      "Cancelar (eliminar definitivamente) tu detalle, fotografías, teléfono y comprobante de nuestra base de datos.",
      "Oponerte a la aparición de tu registro en el Mapa de Parejas.",
    ],
  },
  {
    heading: "9. Menores de edad y canal para solicitudes de privacidad",
    paragraphs: [
      "El servicio está dirigido a mayores de 18 años. Si detectamos que se han subido datos o fotografías de menores sin consentimiento del padre, madre o tutor, procederemos a eliminarlos inmediatamente tras recibir el aviso.",
      `Para ejercer tus derechos ARCO o solicitar la eliminación de un detalle, escríbenos por WhatsApp al +51 ${YAPE_CONFIG.phoneDisplay} indicando el enlace (/d/...) o el número de celular con el que realizaste el pedido. Atenderemos tu solicitud dentro de los plazos establecidos por ley (habitualmente en menos de 48 horas hábiles).`,
    ],
  },
];

export default function PoliticaDePrivacidadPage() {
  return (
    <LegalDocumentShell
      title="Política de Privacidad"
      subtitle="Cómo recopilamos, protegemos y utilizamos tus datos y fotografías en DetallesQR bajo la Ley N.° 29733 del Perú."
      lastUpdated={LAST_UPDATED}
      sections={SECTIONS}
    />
  );
}
