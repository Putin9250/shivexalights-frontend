// Disable this flag to remove all local preview records. Never write fixtures to the API.
const enabled = import.meta.env.DEV;
const titles = ["Halo pendant", "Fluted wall lamp", "Opal chandelier", "Arc floor lamp"];
const categories = ["Pendant lights", "Wall lights", "Chandeliers", "Floor lamps"];
const prices = [4200, 2850, 13400, 6900];

function makeRows(kind, count, fields) {
  return enabled ? Array.from({ length: count }, (_, i) => ({
    _id: `sample-${kind}-${i}`, sample: true, ...fields(i),
  })) : [];
}

function sampleDate(i) {
  const date = new Date();
  date.setDate(date.getDate() - Math.floor(i * 1.6));
  return date.toISOString();
}

export const samples = {
  products: makeRows("product", 4, i => ({ title: `Sample · ${titles[i]}`, categories: [categories[i]], price: prices[i], stock: 4 + i })),
  orders: makeRows("order", 124, i => ({
    name: `Sample order ${i + 1}`, email: `customer${i + 1}@example.invalid`,
    createdAt: sampleDate(Math.floor(i / 9) * 3 + [0,0,0,1,1,2,2,2,2][i % 9]), totalAmount: prices[i % 4] * (1 + i % 3),
    orderStatus: ["Paid", "Shipped", "Delivered", "Delivered", "Processing", "Delivered", "Cancelled"][i % 7], address: "Tilak Nagar", pin: "110018",
  })),
  blogs: makeRows("blog", 2, i => ({ title: ["Sample · Choosing a pendant", "Sample · Lighting a reading corner"][i], excerpt: "Lighting journal preview", createdAt: sampleDate(i), isPublished: false })),
  testimonials: makeRows("review", 2, i => ({ name: `Sample reviewer ${i + 1}`, role: "Homeowner", rating: 5 - i, comment: ["The pendant gives our dining table a warm glow.", "The wall lights fit our reading corner."][i] })),
  subscribers: makeRows("subscriber", 18, i => ({ email: `sample${i + 1}@example.invalid`, subscribedAt: sampleDate(i * 2) })),
};
