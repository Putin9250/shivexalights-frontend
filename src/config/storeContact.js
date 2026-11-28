export const contactDefaults = {
  contactPhone: "+91 7428 277 019",
  contactWhatsApp: "+91 7428 277 019",
  contactEmail: "roysakshi037@gmail.com",
  contactAddress: "4A, 21, Tilak Nagar, Delhi, 110018",
  contactMapUrl: "https://maps.app.goo.gl/PC8B2rEH3dyBRkf29",
  contactMapEmbed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3501.6950531416805!2d77.09881820000001!3d28.6389003!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390d05700119385f%3A0x3e9588d681367092!2sShivexa%20Lighting!5e0!3m2!1sen!2sin!4v1789295831402!5m2!1sen!2sin",
};

export function storeContact(settings) {
  const fields = Object.fromEntries(Object.entries(contactDefaults).map(([key, fallback]) =>
    [key, settings?.[key] || fallback]));
  if (settings?.contactAddress && !settings?.contactMapUrl) {
    fields.contactMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fields.contactAddress)}`;
  }
  if (!settings?.contactMapEmbed && (settings?.contactAddress || settings?.contactMapUrl)) {
    fields.contactMapEmbed = "";
  }
  return {
    ...fields,
    phoneHref: `tel:+${fields.contactPhone.replace(/\D/g, "")}`,
    whatsappNumber: fields.contactWhatsApp.replace(/\D/g, ""),
  };
}
