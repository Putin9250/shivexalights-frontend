import room from "../../Images/what.jpg";
import halo from "../../Images/What2.jpeg";
import timber from "../../Images/what3.webp";
import mirror from "../../Images/what3.jpg";
import globe from "../../Images/what3.jpeg";

export const brand = { name: "Form & Field" };
export const heroPhoto = room;
export const categories = ["All", "Ceiling lights", "Ceiling fans", "Mirror lights", "Ambient lighting"];

export const catalog = [
  { _id: "halo-ceiling", title: "Halo Ceiling Light", category: categories[1], price: 8490, oldPrice: 9990, img: halo, stock: 12, finish: "Brushed brass", dimensions: "45 cm diameter", description: "A slim circular profile with an integrated LED ring. Designed for rooms with limited ceiling clearance." },
  { _id: "timber-fan", title: "Timber Ceiling Fan", category: categories[2], price: 12490, img: timber, stock: 9, finish: "Walnut", dimensions: "132 cm span", description: "Three sculpted blades with a warm wood finish. A clean profile for living rooms and studies." },
  { _id: "frame-mirror", title: "Frame LED Mirror", category: categories[3], price: 10990, img: mirror, stock: 7, finish: "Clear glass", dimensions: "60 × 80 cm", description: "A rectangular mirror with an illuminated perimeter. Its simple frame works well above a vanity or dressing table." },
  { _id: "globe-fan", title: "Globe Ceiling Fan", category: categories[2], price: 13990, oldPrice: 15990, img: globe, stock: 6, finish: "Dark walnut", dimensions: "122 cm span", description: "A ceiling fan with rounded timber blades and an opal glass light. Made for rooms that need both airflow and a soft evening glow." },
  { _id: "dusk-ambient", title: "Dusk Room Lighting", category: categories[4], price: 5490, img: room, stock: 11, finish: "Matte black", dimensions: "Adjustable drop", description: "A pared-back lighting set for layering light across a living space." },
];
export const money = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
