import React, { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { FiGrid, FiShoppingBag, FiBox, FiPlus, FiFileText, FiEdit3, FiStar, FiMail, FiLogOut, FiMenu, FiExternalLink, FiSliders, FiSearch } from "react-icons/fi";
import {
  downloadProductImportTemplate,
  exportRowsToExcel,
  readProductImportFile,
} from "../../utils/exportExcel";
import BrandLogo from "../../../Images/shivexa-lighting-logo.png";
import { API_URL } from "../../config/api";
import "./AdminPanel.scss";
import "./AdminWorkspace.scss";
import StorefrontSettings from "./StorefrontSettings";
import ShoppingGuideEditor from "./ShoppingGuideEditor";
import MetaFields, { metaFields } from "./MetaFields";
import { samples } from "./adminSampleData";
import AdminAnalytics from "./AdminAnalytics";
import AdminConfirm from "./AdminConfirm";
import { AdminListPagination, useListPagination } from "./AdminListPagination";

const API = API_URL;
const orderStatuses = ["Pending", "COD", "Paid", "Processing", "Shipped", "Delivered", "Cancelled"];
const orderMoney = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const getOrderStatus = (order) => orderStatuses.find((status) =>
  status.toLowerCase() === String(order.orderStatus || "").toLowerCase()) || "Pending";
const getPaymentMethod = (order) => /^COD_/i.test(order.paymentId || "") || getOrderStatus(order) === "COD"
  ? "Cash on delivery" : order.paymentId || getOrderStatus(order) === "Paid" ? "Online payment" : "Not recorded";
const productPhotoLabels = ["Main photo URL", "Room photo URL", "Detail photo URL", "Alternate angle URL"];
const navGroups = [
  { label: "Workspace", items: [["dashboard", "Overview", FiGrid], ["orders", "Orders", FiShoppingBag]] },
  { label: "Catalog", items: [["products", "Products", FiBox], ["add", "Add product", FiPlus]] },
  { label: "Content", items: [["storefront", "Storefront", FiSliders], ["seo", "SEO", FiSearch], ["blog", "Blog posts", FiFileText], ["blog-editor", "Blog editor", FiEdit3], ["testimonials", "Testimonials", FiStar], ["newsletter", "Subscribers", FiMail]] },
  { label: "Pages", items: [["shopping-guides", "Shopping guides", FiFileText]] },
];
const tabDescriptions = {
  orders: "Review customer orders and update fulfillment status.",
  products: "Find products, review categories and export your catalog.",
  add: "Add one product or import several from a spreadsheet.",
  storefront: "Manage the announcement, homepage hero and visible sections.",
  seo: "Control the homepage title, description and keywords.",
  blog: "Manage published articles and drafts.",
  "blog-editor": "Write and prepare articles for the lighting journal.",
  testimonials: "Manage the reviews displayed on the storefront.",
  newsletter: "Find, remove or export newsletter subscribers.",
  "shopping-guides": "Edit shipping, returns and fitting advice shown on the storefront.",
};
const missingMeta = (product) => !product.seoTitle?.trim() || !product.seoDescription?.trim();

// ─── Icons ────────────────────────────────────────────────────────────────────
const Icon = ({ name }) => {
  const icons = {
    dashboard: "📊",
    orders: "📦",
    products: "💡",
    add: "➕",
    blog: "✍️",
    testimonials: "⭐",
    newsletter: "✉️",
    logout: "🚪",
    menu: "☰",
    close: "✕",
    trash: "🗑",
    edit: "✏️",
    eye: "👁",
    check: "✅",
  };
  return <span className="nav-icon">{icons[name] || "•"}</span>;
};

// ─── Stats Card ───────────────────────────────────────────────────────────────
const StatCard = ({ label, value, onClick }) => (
  <button type="button" className="stat-card" onClick={onClick}>
    <span className="stat-value">{value}</span>
    <span className="stat-label">{label}</span>
  </button>
);

// ─── Main Component ───────────────────────────────────────────────────────────
const AdminPanel = () => {
  const location = useLocation();
  const navigate = useNavigate();
  // Auth
  const [isAuthorized, setIsAuthorized] = useState(
    () => sessionStorage.getItem("shivexa_admin_authorized") === "true",
  );
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState(false);
  const correctPassword = import.meta.env.VITE_ADMIN_PASSWORD;

  // Layout
  const [activeTab, setActiveTab] = useState(
    () => new URLSearchParams(location.search).get("tab") || "dashboard",
  );
  const [sidebarOpen, setSidebarOpen] = useState(() => !window.matchMedia("(max-width: 800px)").matches);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [loading, setLoading] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  // Data
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [blogs, setBlogs] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productDraft, setProductDraft] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [productCategory, setProductCategory] = useState("");
  const [menuQuery, setMenuQuery] = useState("");
  const [seoOnly, setSeoOnly] = useState(false);
  const [blogQuery, setBlogQuery] = useState("");
  const [blogAccessKey, setBlogAccessKey] = useState("");
  const [testimonialQuery, setTestimonialQuery] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [subscriberSearch, setSubscriberSearch] = useState("");

  // Product form
  const emptyProduct = {
    title: "",
    description: "",
    price: "",
    oldPrice: "",
    img: "",
    img2: "",
    img3: "",
    img4: "",
    categories: "",
    isNew: false,
    isFeatured: false,
    isTrending: false,
    stock: "",
  };
  const [newProduct, setNewProduct] = useState(emptyProduct);
  const [sizeRows, setSizeRows] = useState([
    { name: "", price: "", stock: "" },
  ]);
  const [newProductRecommendations, setNewProductRecommendations] = useState(
    [],
  );
  const [editRecommendationSearch, setEditRecommendationSearch] = useState("");
  const [addRecommendationSearch, setAddRecommendationSearch] = useState("");
  const [importingProducts, setImportingProducts] = useState(false);

  // Blog form
  const [blogProductSearch, setBlogProductSearch] = useState("");
  const emptyBlog = {
    relatedProducts: [],
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    coverImg: "",
    author: "Shivexa Lighting Editorial",
    tags: "",
    isPublished: true,
    seoTitle: "",
    seoDescription: "",
  };
  const [blogForm, setBlogForm] = useState(emptyBlog);
  const [editingBlog, setEditingBlog] = useState(null);

  // Testimonial form
  const emptyTestimonial = {
    name: "",
    role: "Verified Customer",
    rating: 5,
    comment: "",
    avatar: "",
    isFeatured: true,
  };
  const [testimonialForm, setTestimonialForm] = useState(emptyTestimonial);

  useEffect(() => {
    setActiveTab(
      new URLSearchParams(location.search).get("tab") || "dashboard",
    );
  }, [location.search]);

  const goToTab = (tab) => {
    setActiveTab(tab);
    if (window.matchMedia("(max-width: 800px)").matches) setSidebarOpen(false);
    navigate({
      pathname: "/admin",
      search: tab === "dashboard" ? "" : `?tab=${tab}`,
    });
  };

  // ─── Auth ─────────────────────────────────────────────────────────────────
  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (password === correctPassword) {
      sessionStorage.setItem("shivexa_admin_authorized", "true");
      setIsAuthorized(true);
      setPasswordError(false);
    } else {
      setPasswordError(true);
      setPassword("");
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("shivexa_admin_authorized");
    setIsAuthorized(false);
    setBlogAccessKey("");
    setBlogs([]);
  };

  const notify = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: "", text: "" }), 3000);
  };

  // ─── Fetch helpers ────────────────────────────────────────────────────────
  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API}/orders`);
      setOrders(r.data || []);
    } catch {
      notify("error", "Failed to load orders");
    }
    setLoading(false);
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const first = (await axios.get(`${API}/products?limit=100&page=1`)).data;
      const items = Array.isArray(first) ? first : [...first.products];
      for (let page = 2; page <= first.totalPages; page += 1) {
        const { data } = await axios.get(`${API}/products?limit=100&page=${page}`);
        items.push(...data.products);
      }
      setProducts([...new Map(items.map((item) => [item._id, item])).values()]);
    } catch {
      notify("error", "Failed to load products");
    }
    setLoading(false);
  }, []);

  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API}/blogs`);
      setBlogs(r.data || []);
    } catch {
      notify("error", "Failed to load blogs");
    }
    setLoading(false);
  }, []);

  const loadBlogDrafts = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const { data } = await axios.get(`${API}/admin/blogs`, {
        headers: { Authorization: `Bearer ${blogAccessKey.trim()}` },
      });
      setBlogs(data);
      setBlogAccessKey("");
      notify("success", "Published posts and drafts loaded");
    } catch (error) {
      notify("error", error.response?.data?.error || "Could not load drafts");
    } finally {
      setLoading(false);
    }
  };

  const fetchTestimonials = useCallback(async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API}/testimonials`);
      setTestimonials(r.data || []);
    } catch {
      notify("error", "Failed to load testimonials");
    }
    setLoading(false);
  }, []);

  const fetchSubscribers = useCallback(async () => {
    setLoading(true);
    try {
      const r = await axios.get(`${API}/subscribers`);
      setSubscribers(r.data || []);
    } catch {
      notify("error", "Failed to load newsletter subscribers");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!isAuthorized) return;
    if (activeTab === "dashboard") {
      fetchOrders();
      fetchProducts();
      fetchBlogs();
      fetchTestimonials();
      fetchSubscribers();
    }
    if (activeTab === "orders") fetchOrders();
    if (["products", "add", "product-detail", "blog-editor"].includes(activeTab))
      fetchProducts();
    if (activeTab === "blog") fetchBlogs();
    if (activeTab === "testimonials") fetchTestimonials();
    if (activeTab === "newsletter") fetchSubscribers();
  }, [activeTab, isAuthorized]);

  // ─── Orders ───────────────────────────────────────────────────────────────
  const updateOrderStatus = async (id, status) => {
    try {
      const { data } = await axios.patch(`${API}/orders/${id}`, { status });
      setOrders((prev) => prev.map((o) => (o._id === id ? data : o)));
      setSelectedOrder((prev) => (prev?._id === id ? data : prev));
      notify("success", "Order status updated");
    } catch {
      notify("error", "Failed to update order");
    }
  };

  const deleteOrder = async (id) => {
    try {
      await axios.delete(`${API}/orders/${id}`);
      setOrders((prev) => prev.filter((o) => o._id !== id));
      notify("success", "Order deleted");
    } catch {
      notify("error", "Failed to delete order");
    }
  };

  // ─── Products ─────────────────────────────────────────────────────────────
  const deleteProduct = async (id) => {
    try {
      await axios.delete(`${API}/products/${id}`);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      notify("success", "Product deleted");
    } catch {
      notify("error", "Failed to delete product");
    }
  };

  const openProductDetail = (product) => {
    setSelectedProduct(product);
    setProductDraft({
      ...product,
      categoriesText: (product.categories || []).join(", "),
      sizesText: (product.sizes || [])
        .map(
          (size) =>
            `${size.name}:${size.price}${size.stock !== undefined ? `:${size.stock}` : ""}`,
        )
        .join(", "),
    });
    setActiveTab("product-detail");
  };

  const saveProductChanges = async (e) => {
    e.preventDefault();
    if (!productDraft?.title || productDraft.price === "") {
      notify("error", "Product title and price are required");
      return;
    }
    const sizes = (productDraft.sizesText || "")
      .split(",")
      .map((entry) => {
        const [name, price, stock] = entry.trim().split(":");
        return name && price !== undefined
          ? {
              name: name.trim(),
              price: Number(price),
              ...(stock !== undefined && stock !== ""
                ? { stock: Number(stock) }
                : {}),
            }
          : null;
      })
      .filter(Boolean);
    const payload = {
      title: productDraft.title,
      description: productDraft.description || "",
      ...Object.fromEntries(metaFields.map(([key]) => [key, productDraft[key] || ""])),
      price: Number(productDraft.price),
      oldPrice: productDraft.oldPrice
        ? Number(productDraft.oldPrice)
        : undefined,
      stock: Number(productDraft.stock) || 0,
      categories: (productDraft.categoriesText || "")
        .split(",")
        .map((category) => category.trim())
        .filter(Boolean),
      img: productDraft.img || "",
      img2: productDraft.img2 || "",
      img3: productDraft.img3 || "",
      img4: productDraft.img4 || "",
      isNew: Boolean(productDraft.isNew),
      isFeatured: Boolean(productDraft.isFeatured),
      isTrending: Boolean(productDraft.isTrending),
      sizes,
      recommendedProducts: (productDraft.recommendedProducts || [])
        .map((item) => item._id || item)
        .filter((item) => item && item !== selectedProduct._id)
        .slice(0, 8),
    };
    try {
      const { data } = await axios.put(
        `${API}/products/${selectedProduct._id}`,
        payload,
      );
      setProducts((prev) =>
        prev.map((product) => (product._id === data._id ? data : product)),
      );
      setSelectedProduct(data);
      setProductDraft({
        ...data,
        categoriesText: (data.categories || []).join(", "),
        sizesText: (data.sizes || [])
          .map(
            (size) =>
              `${size.name}:${size.price}${size.stock !== undefined ? `:${size.stock}` : ""}`,
          )
          .join(", "),
      });
      notify("success", "Product updated");
    } catch {
      notify("error", "Failed to update product");
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!newProduct.title || !newProduct.price) {
      notify("error", "Title and price are required");
      return;
    }
    const sizes = sizeRows
      .filter((r) => r.name.trim() && r.price !== "")
      .map((r) => ({
        name: r.name.trim(),
        price: Number(r.price),
        ...(r.stock !== "" ? { stock: Number(r.stock) } : {}),
      }));
    try {
      const payload = {
        ...newProduct,
        price: Number(newProduct.price),
        oldPrice: newProduct.oldPrice ? Number(newProduct.oldPrice) : undefined,
        stock: Number(newProduct.stock) || 0,
        categories: newProduct.categories.split(",").map((c) => c.trim()),
        sizes,
        recommendedProducts: newProductRecommendations.slice(0, 8),
      };
      const r = await axios.post(`${API}/products`, payload);
      setProducts((prev) => [r.data, ...prev]);
      setNewProduct(emptyProduct);
      setSizeRows([{ name: "", price: "", stock: "" }]);
      setNewProductRecommendations([]);
      notify("success", "Product added successfully!");
      goToTab("products");
    } catch {
      notify("error", "Failed to add product");
    }
  };

  const handleProductImport = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImportingProducts(true);
    try {
      const importedRows = await readProductImportFile(file);
      const created = [];
      const failures = [];
      for (const row of importedRows) {
        try {
          const response = await axios.post(`${API}/products`, row.payload);
          created.push({ ...row, product: response.data });
        } catch {
          failures.push(`Row ${row.rowNumber}`);
        }
      }
      const referenceProducts = [
        ...products,
        ...created.map((item) => item.product),
      ];
      const byId = new Map(
        referenceProducts.map((product) => [String(product._id), product._id]),
      );
      const byTitle = new Map(
        referenceProducts.map((product) => [
          String(product.title || "")
            .trim()
            .toLowerCase(),
          product._id,
        ]),
      );
      const finalized = [];
      for (const item of created) {
        const recommendedProducts = item.recommendations
          .map(
            (reference) =>
              byId.get(reference) || byTitle.get(reference.toLowerCase()),
          )
          .filter(Boolean)
          .slice(0, 8);
        const response = await axios.put(
          `${API}/products/${item.product._id}`,
          { ...item.payload, recommendedProducts },
        );
        finalized.push(response.data);
      }
      setProducts((prev) => [...finalized, ...prev]);
      const status = `${finalized.length} product${finalized.length === 1 ? "" : "s"} imported${failures.length ? `; ${failures.join(", ")} could not be added` : ""}`;
      notify(finalized.length ? "success" : "error", status);
    } catch (error) {
      notify("error", error.message || "Could not import this Excel file");
    } finally {
      setImportingProducts(false);
    }
  };

  // ─── Blogs ────────────────────────────────────────────────────────────────
  const handleBlogSubmit = async (e) => {
    e.preventDefault();
    if (!blogForm.title || !blogForm.content) {
      notify("error", "Title and content are required");
      return;
    }
    const payload = {
      ...blogForm,
      tags: blogForm.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    };
    try {
      if (editingBlog) {
        const r = await axios.put(`${API}/blogs/${editingBlog}`, payload);
        setBlogs((prev) =>
          prev.map((b) => (b._id === editingBlog ? r.data : b)),
        );
        notify("success", "Blog updated!");
        setEditingBlog(null);
      } else {
        const r = await axios.post(`${API}/blogs`, payload);
        setBlogs((prev) => [r.data, ...prev]);
        notify("success", "Blog published!");
      }
      setBlogForm(emptyBlog);
    } catch {
      notify("error", "Failed to save blog");
    }
  };

  const editBlog = (blog) => {
  setEditingBlog(blog._id);
  setBlogForm({
    ...blog,
    relatedProducts: blog.relatedProducts || [],
    tags: (blog.tags || []).join(", "),
    seoTitle: blog.seoTitle || "",
    seoDescription: blog.seoDescription || "",
  });
  goToTab("blog-editor");
};

  const deleteBlog = async (id) => {
    try {
      await axios.delete(`${API}/blogs/${id}`);
      setBlogs((prev) => prev.filter((b) => b._id !== id));
      notify("success", "Blog deleted");
    } catch {
      notify("error", "Failed to delete blog");
    }
  };

  // ─── Testimonials ─────────────────────────────────────────────────────────
  const handleTestimonialSubmit = async (e) => {
    e.preventDefault();
    if (!testimonialForm.name || !testimonialForm.comment) {
      notify("error", "Name and comment required");
      return;
    }
    try {
      const r = await axios.post(`${API}/testimonials`, testimonialForm);
      setTestimonials((prev) => [r.data, ...prev]);
      setTestimonialForm(emptyTestimonial);
      notify("success", "Testimonial added!");
    } catch {
      notify("error", "Failed to add testimonial");
    }
  };

  const deleteTestimonial = async (id) => {
    try {
      await axios.delete(`${API}/testimonials/${id}`);
      setTestimonials((prev) => prev.filter((t) => t._id !== id));
      notify("success", "Testimonial deleted");
    } catch {
      notify("error", "Failed to delete testimonial");
    }
  };

  const deleteSubscriber = async (id) => {
    try {
      await axios.delete(`${API}/subscribers/${id}`);
      setSubscribers((prev) => prev.filter((s) => s._id !== id));
      notify("success", "Subscriber removed");
    } catch {
      notify("error", "Failed to remove subscriber");
    }
  };

  // ─── Helpers ──────────────────────────────────────────────────────────────
  const productCategories = [...new Set([...products, ...samples.products].flatMap((product) =>
    (product.categories || []).map((category) => category.trim()).filter(Boolean)))].sort();
  const filteredProducts = [...products, ...samples.products].filter((product) => {
    const query = searchTerm.trim().toLowerCase();
    const matchesQuery = [product.title, product._id].some((value) => value?.toLowerCase().includes(query));
    return matchesQuery && (!seoOnly || missingMeta(product)) && (!productCategory ||
      product.categories?.some((category) => category.trim() === productCategory));
  });
  const visibleBlogs = [...blogs, ...samples.blogs].filter((blog) => [blog.title, blog.slug, blog.author]
    .some((value) => value?.toLowerCase().includes(blogQuery.trim().toLowerCase())));
  const visibleTestimonials = [...testimonials, ...samples.testimonials].filter((review) => [review.name, review.role, review.comment]
    .some((value) => value?.toLowerCase().includes(testimonialQuery.trim().toLowerCase())));

  const filteredOrders = [...orders, ...samples.orders].filter((order) => {
    const needle = orderSearch.trim().toLowerCase().replace(/^ord-/, "");
    const matchesSearch =
      !needle ||
      [order.name, order.email, order.userEmail, order._id, order.phoneNumber, order.pin].some((value) =>
        value?.toLowerCase().includes(needle),
      );
    const matchesStatus =
      orderStatusFilter === "all" ||
      getOrderStatus(order) === orderStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredSubscribers = [...subscribers, ...samples.subscribers].filter((subscriber) =>
    subscriber.email?.toLowerCase().includes(subscriberSearch.toLowerCase()),
  );

  const recentOrders = [...orders, ...samples.orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const recentList = useListPagination(recentOrders);
  const orderList = useListPagination(filteredOrders, JSON.stringify([orderSearch, orderStatusFilter]));
  const productList = useListPagination(filteredProducts, JSON.stringify([searchTerm, productCategory, seoOnly]));
  const blogList = useListPagination(visibleBlogs, blogQuery);
  const testimonialList = useListPagination(visibleTestimonials, testimonialQuery);
  const subscriberList = useListPagination(filteredSubscribers, subscriberSearch);

  const exportOrders = () => {
    const didExport = exportRowsToExcel({
      fileName: "shivexa-orders",
      sheetName: "Orders",
      rows: filteredOrders.filter((row) => !row.sample).map((order) => ({
        "Order ID": `ORD-${order._id?.slice(-6) || ""}`,
        "Placed on": formatDate(order.createdAt),
        Status: getOrderStatus(order),
        Customer: order.name || "",
        Email: order.email || order.userEmail || "",
        Phone: order.phoneNumber || "",
        Address: [order.address, order.pin].filter(Boolean).join(", "),
        "Payment method": getPaymentMethod(order),
        "Payment ID": order.paymentId || "",
        Items: (order.products || [])
          .map(
            (item) =>
              `${item.title || "Product"}${item.size ? ` (${item.size})` : ""} × ${item.quantity || 1} @ ₹${item.price || 0}`,
          )
          .join(" | "),
        "Order total": Number(order.totalAmount || 0),
      })),
    });
    if (!didExport) notify("error", "There are no matching orders to export");
  };

  const exportProducts = () => {
    const didExport = exportRowsToExcel({
      fileName: "shivexa-products",
      sheetName: "Products",
      rows: filteredProducts.filter((row) => !row.sample).map((product) => ({
        Title: product.title || "",
        Description: product.description || "",
        Price: Number(product.price || 0),
        "Old price": Number(product.oldPrice || 0),
        "Meta title": product.seoTitle || "",
        "Meta description": product.seoDescription || "",
        "Meta keywords": product.seoKeywords || "",
        Stock: product.stock ?? "",
        Categories: (product.categories || []).join(", "),
        "Image 1 URL": product.img || "",
        "Image 2 URL": product.img2 || "",
        "Image 3 URL": product.img3 || "",
        "Image 4 URL": product.img4 || "",
        Sizes: (product.sizes || [])
          .map(
            (size) =>
              `${size.name || "Size"}:${size.price ?? ""}${size.stock !== undefined && size.stock !== "" ? `:${size.stock}` : ""}`,
          )
          .join(", "),
        "New Arrival": product.isNew ? "TRUE" : "FALSE",
        Featured: product.isFeatured ? "TRUE" : "FALSE",
        Trending: product.isTrending ? "TRUE" : "FALSE",
        "Recommended Products (IDs or titles)": (
          product.recommendedProducts || []
        )
          .map((item) => item._id || item)
          .join(" | "),
      })),
    });
    if (!didExport) notify("error", "There are no matching products to export");
  };

  const exportTestimonials = () => {
    const didExport = exportRowsToExcel({
      fileName: "shivexa-client-feedback",
      sheetName: "Client Feedback",
      rows: visibleTestimonials.filter((row) => !row.sample).map((testimonial) => ({
        Name: testimonial.name || "",
        Role: testimonial.role || "",
        Rating: testimonial.rating || "",
        Featured: testimonial.isFeatured === false ? "No" : "Yes",
        Review: testimonial.comment || "",
        "Avatar URL": testimonial.avatar || "",
      })),
    });
    if (!didExport) notify("error", "There are no testimonials to export");
  };

  const exportSubscribers = () => {
    const didExport = exportRowsToExcel({
      fileName: "shivexa-newsletter-subscribers",
      sheetName: "Subscribers",
      rows: filteredSubscribers.filter((row) => !row.sample).map((subscriber) => ({
        Email: subscriber.email || "",
        "Subscribed on": formatDate(
          subscriber.subscribedAt || subscriber.createdAt,
        ),
      })),
    });
    if (!didExport)
      notify("error", "There are no matching subscribers to export");
  };

  const openOrderDetail = (order) => {
    setSelectedOrder(order);
    setActiveTab("order-detail");
  };

  const formatDate = (d) =>
    new Date(d).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  // ─── Login Screen ─────────────────────────────────────────────────────────
  if (!isAuthorized) {
    return (
      <div className="admin-login">
        <div className="login-card">
          <div className="login-brand">
            <img
              className="login-logo"
              src={BrandLogo}
              alt="Shivexa Lighting"
            />
            <h1>Shivexa Lighting Admin</h1>
            <p>Control Panel — Restricted Access</p>
          </div>
          <form onSubmit={handlePasswordSubmit}>
            <div className="input-wrap">
              <input
                type="password"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
              />
            </div>
            {passwordError && (
              <p className="login-error">
                Incorrect password. Please try again.
              </p>
            )}
            <button type="submit" className="login-btn">
              Unlock Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ─── Sidebar nav items ────────────────────────────────────────────────────
  const currentSection = activeTab === "order-detail" ? "orders" :
    activeTab === "product-detail" ? "products" : activeTab;
  const activeLabel = navGroups.flatMap(({ items }) => items)
    .find(([id]) => id === activeTab)?.[1];

  // ─── Dashboard render ─────────────────────────────────────────────────────
  return (
    <div
      className={`admin-dashboard ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}
    >
      <header className="admin-topbar">
        <div className="admin-title">
          <button className="admin-menu-button" type="button" onClick={() => setSidebarOpen((open) => !open)}
            aria-label={sidebarOpen ? "Collapse navigation" : "Expand navigation"}
            aria-expanded={sidebarOpen} aria-controls="admin-navigation"><FiMenu /></button>
          <img className="admin-top-logo" src={BrandLogo} alt="" />
          <span className="admin-top-brand">Shivexa Lighting</span>
          <h2>{activeTab === "order-detail" ? "Order details" :
            activeTab === "product-detail" ? "Product details" : activeLabel || "Overview"}</h2>
        </div>
        <a className="admin-store-link" href="/" target="_blank" rel="noreferrer" aria-label="View storefront">
          <span>View storefront</span><FiExternalLink aria-hidden="true" />
        </a>
        {message.text && <div role="status" className={`toast toast-${message.type}`}>{message.text}</div>}
      </header>
      <aside className="admin-sidebar">

        <nav className="sidebar-nav" id="admin-navigation" aria-label="Admin navigation">
          {sidebarOpen && <input className="admin-menu-search" type="search" placeholder="Search menu…" aria-label="Search admin menu"
            value={menuQuery} onChange={(event) => setMenuQuery(event.target.value)} />}
          {navGroups.map(({ label, items }) => {
            const visible = sidebarOpen ? items.filter(([, name]) =>
              name.toLowerCase().includes(menuQuery.trim().toLowerCase())) : items;
            return visible.length > 0 && (
            <div className="admin-nav-group" key={label}>
              {sidebarOpen && <p>{label}</p>}
              {visible.map(([id, name, NavIcon]) => (
                <button key={id} className={`nav-item ${currentSection === id ? "active" : ""}`}
                  onClick={() => goToTab(id)} title={name} aria-label={name}
                  aria-current={currentSection === id ? "page" : undefined}>
                  <NavIcon aria-hidden="true" />
                  {sidebarOpen && <span>{name}</span>}
                </button>
              ))}
            </div>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <button className="nav-item logout-btn" onClick={handleLogout} aria-label="Log out" title="Log out">
            <FiLogOut aria-hidden="true" />
            {sidebarOpen && <span>Log Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main">

        <div className="admin-content">
          {tabDescriptions[activeTab] && <div className="admin-tab-intro">
            <h3>{activeLabel}</h3><p>{tabDescriptions[activeTab]}</p>
          </div>}
          {activeTab === "storefront" && <StorefrontSettings />}
          {activeTab === "seo" && <StorefrontSettings seo />}
          {activeTab === "shopping-guides" && <ShoppingGuideEditor />}
          {/* ── DASHBOARD ── */}
          {activeTab === "dashboard" && (
            <div className="dashboard-view">
              <section className="admin-overview-header">
                <div><h3>Store overview</h3><p>{samples.orders.length ? "Local preview includes sample records." : "Manage your catalog, orders and homepage."}</p></div>
                <button className="btn-primary" onClick={() => goToTab("add")}><FiPlus /> Add product</button>
              </section>
              <div className="stats-row">
                <StatCard
                  label="Total Orders"
                  value={orders.length + samples.orders.length}
                  onClick={() => goToTab("orders")}
                />
                <StatCard
                  label="Total Products"
                  value={products.length + samples.products.length}
                  onClick={() => goToTab("products")}
                />
                <StatCard
                  label="Blog Posts"
                  value={blogs.length + samples.blogs.length}
                  onClick={() => goToTab("blog")}
                />
                <StatCard
                  label="Testimonials"
                  value={testimonials.length + samples.testimonials.length}
                  onClick={() => goToTab("testimonials")}
                />
                <StatCard
                  label="Subscribers"
                  value={subscribers.length + samples.subscribers.length}
                  onClick={() => goToTab("newsletter")}
                />
              </div>

              {products.some(missingMeta) && <section className="admin-attention">
                <div><h3>Needs attention</h3>
                  <p>{products.filter(missingMeta).length} products use a default meta title or description.</p>
                </div>
                <button className="btn-secondary" onClick={() => {
                  setSearchTerm("");
                  setProductCategory("");
                  setSeoOnly(true);
                  goToTab("products");
                }}>Review products</button>
              </section>}
              <AdminAnalytics orders={[...orders, ...samples.orders]} products={[...products, ...samples.products]} subscribers={[...subscribers, ...samples.subscribers]} />
              <div className="recent-section">
                <div className="admin-recent-heading"><h3>Recent orders</h3>
                  <button className="btn-secondary" onClick={() => goToTab("orders")}>View all</button>
                </div>
                <AdminListPagination list={recentList} label="recent orders" />
                <div className="recent-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Customer</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentList.rows.map((o) => (
                        <tr key={o._id}>
                          <td>{o.name || o.email}</td>
                          <td>{orderMoney.format(o.totalAmount || 0)}</td>
                          <td>
                            <span
                              className={`status-badge status-${getOrderStatus(o).toLowerCase()}`}
                            >
                              {getOrderStatus(o)}
                            </span>
                          </td>
                          <td>{formatDate(o.createdAt)}</td>
                        </tr>
                      ))}
                      {orders.length + samples.orders.length === 0 && (
                        <tr>
                          <td colSpan={4} className="empty-row">
                            No orders yet
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ── ORDERS ── */}
          {activeTab === "orders" && (
            <div className="section-view">
              {loading && <div className="loading-bar">Loading...</div>}
              <div className="section-controls">
                <input
                  className="search-input"
                  aria-label="Search orders"
                  placeholder="Search name, email, phone, PIN or order ID…"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                />
                <select
                  className="filter-select"
                  aria-label="Filter by order status"
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                >
                  {["all", ...orderStatuses].map((status) => (
                    <option key={status} value={status}>
                      {status === "all" ? "All statuses" : status}
                    </option>
                  ))}
                </select>
                {(orderSearch || orderStatusFilter !== "all") && (
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      setOrderSearch("");
                      setOrderStatusFilter("all");
                    }}
                  >
                    Reset
                  </button>
                )}
                <button className="btn-primary" onClick={exportOrders}>
                  Export Excel
                </button>
              </div>
              {!loading && filteredOrders.length === 0 && (
                <div className="empty-state">
                  No orders match these filters.
                </div>
              )}
              <AdminListPagination list={orderList} label="orders" />
              <div className="orders-grid">
                {filteredOrders.length > 0 && <div className="admin-list-heading admin-order-columns" aria-hidden="true">
                  <span>Order and customer</span><span>Delivery and total</span><span>Fulfilment</span>
                </div>}
                {orderList.rows.map((order) => (
                  <div key={order._id} className="order-card">
                    <div className="order-top">
                      <div>
                        <span className="order-id">
                          ORD-{order._id.slice(-6)}
                        </span>
                        <p className="order-customer">{order.name || order.email || "Customer"}</p>
                        {(order.email || order.userEmail) && <small>{order.email || order.userEmail}</small>}
                        {order.phoneNumber && <small>{order.phoneNumber}</small>}
                        {order.sample && <small>Sample order</small>}
                      </div>
                      <span
                        className={`status-badge status-${getOrderStatus(order).toLowerCase()}`}
                      >
                        {getOrderStatus(order)}
                      </span>
                    </div>
                    <div className="order-info">
                      <p>
                        <strong>{orderMoney.format(order.totalAmount || 0)}</strong>
                      </p>
                      <p>
                        {[order.address, order.pin].filter(Boolean).join(", ") || "Address unavailable"}
                      </p>
                      <p className="order-date">{formatDate(order.createdAt)}</p>
                      <p className="order-payment-method">{getPaymentMethod(order)}</p>
                    </div>
                    <div className="order-actions">
                      <select
                        disabled={order.sample}
                        aria-label={"Status for order " + order._id.slice(-6)}
                        value={getOrderStatus(order)}
                        onChange={(e) =>
                          updateOrderStatus(order._id, e.target.value)
                        }
                      >
                        {orderStatuses.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                      <button
                        className="btn-secondary"
                        disabled={order.sample}
                      onClick={() => openOrderDetail(order)}
                      >
                        View details
                      </button>
                      <button
                        className="btn-danger"
                        disabled={order.sample}
                      onClick={() => setConfirmation({ title: "Delete order?", label: "Delete order", detail: "This removes the order from the order list.", run: () => deleteOrder(order._id) })}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── ORDER DETAILS ── */}
          {activeTab === "order-detail" && selectedOrder && (
            <div className="order-detail-view">
              <div className="order-detail-header">
                <button
                  className="back-button"
                  onClick={() => goToTab("orders")}
                >
                  ← Back to orders
                </button>
                <div>
                  <span className="order-id">
                    ORD-{selectedOrder._id.slice(-6)}
                  </span>
                  <h3>
                    {selectedOrder.name ||
                      selectedOrder.email ||
                      "Customer order"}
                  </h3>
                  <p>Placed {formatDate(selectedOrder.createdAt)}</p>
                </div>
                <div className="detail-status">
                  <span
                    className={`status-badge status-${getOrderStatus(selectedOrder).toLowerCase()}`}
                  >
                    {getOrderStatus(selectedOrder)}
                  </span>
                  <select
                    aria-label="Order status"
                    value={getOrderStatus(selectedOrder)}
                    onChange={(e) =>
                      updateOrderStatus(selectedOrder._id, e.target.value)
                    }
                  >
                    {orderStatuses.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="order-detail-grid">
                <section className="detail-card customer-card">
                  <h4>Customer</h4>
                  <p>
                    <strong>{selectedOrder.name || "—"}</strong>
                  </p>
                  <p>
                    {selectedOrder.email ||
                      selectedOrder.userEmail ||
                      "No email provided"}
                  </p>
                  <p>
                    {selectedOrder.phoneNumber || "No phone number provided"}
                  </p>
                </section>
                <section className="detail-card">
                  <h4>Delivery address</h4>
                  <p>{selectedOrder.address || "No address provided"}</p>
                  <p>{selectedOrder.pin ? `PIN ${selectedOrder.pin}` : ""}</p>
                </section>
                <section className="detail-card">
                  <h4>Payment</h4>
                  <p>
                    <strong>
                      {getPaymentMethod(selectedOrder)}
                    </strong>
                  </p>
                  <p className="payment-id">
                    {selectedOrder.paymentId || "Payment ID unavailable"}
                  </p>
                </section>
              </div>

              <section className="detail-card order-items-card">
                <div className="items-heading">
                  <h4>Items ordered</h4>
                  <strong>
                    ₹
                    {Number(selectedOrder.totalAmount || 0).toLocaleString(
                      "en-IN",
                    )}
                  </strong>
                </div>
                {(selectedOrder.products || []).length === 0 ? (
                  <p className="empty-row">
                    No item details were saved for this order.
                  </p>
                ) : (
                  <div className="order-items-list">
                    {selectedOrder.products.map((item, index) => (
                      <div
                        className="order-line-item"
                        key={`${item.documentId || item.id || item.title}-${index}`}
                      >
                        {item.img ? (
                          <img src={item.img} alt={item.title || "Product"} />
                        ) : (
                          <div className="order-item-image">💡</div>
                        )}
                        <div className="order-item-name">
                          <strong>{item.title || "Product"}</strong>
                          <span>
                            {item.size ? `Size: ${item.size}` : "Standard size"}
                          </span>
                        </div>
                        <span>Qty {item.quantity || 1}</span>
                        <strong>
                          ₹{Number(item.price || 0).toLocaleString("en-IN")}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
                <div className="order-total-row">
                  <span>Order total</span>
                  <strong>
                    ₹
                    {Number(selectedOrder.totalAmount || 0).toLocaleString(
                      "en-IN",
                    )}
                  </strong>
                </div>
              </section>
            </div>
          )}

          {/* ── PRODUCTS LIST ── */}
          {activeTab === "products" && (
            <div className="section-view">
              <div className="section-controls">
                <input
                  className="search-input"
                  type="text"
                  placeholder="Search products by title or ID…"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <select className="filter-select" aria-label="Product category"
                  value={productCategory} onChange={(event) => setProductCategory(event.target.value)}>
                  <option value="">All categories</option>
                  {productCategories.map((category) => <option key={category}>{category}</option>)}
                </select>
                <label className="admin-filter-check"><input type="checkbox" checked={seoOnly}
                  onChange={(event) => setSeoOnly(event.target.checked)} /> Missing custom SEO</label>
                {(searchTerm || productCategory || seoOnly) && (
                  <button
                    className="btn-secondary"
                    onClick={() => { setSearchTerm(""); setProductCategory(""); setSeoOnly(false); }}
                  >
                    Reset filters
                  </button>
                )}
                <button className="btn-secondary" onClick={exportProducts}>
                  Export Excel
                </button>
                <button
                  className="btn-primary"
                  onClick={() => goToTab("add")}
                >
                  + Add Product
                </button>
              </div>
              {loading && <div className="loading-bar">Loading...</div>}
              <AdminListPagination list={productList} label="products" />
              <div className="products-grid">
                {filteredProducts.length > 0 && <div className="admin-list-heading admin-product-columns" aria-hidden="true">
                  <span>Product</span><span>Price and stock</span><span>Category and labels</span><span>Actions</span>
                </div>}
                {productList.rows.map((p) => (
                  <div key={p._id} className="product-card-admin">
                    <div className="admin-product-name">
                      <span className="admin-product-photo">
                        <FiBox aria-hidden="true" />
                        {typeof p.img === "string" && p.img && <img src={p.img} alt="" loading="lazy"
                          onError={(event) => { event.currentTarget.hidden = true; }} />}
                      </span>
                      <h4>{p.title}</h4>
                    </div>
                    <div className="product-info">
                      <div className="product-meta">
                        <span className="price-tag">₹{p.price}</span>
                        {p.oldPrice && (
                          <span className="old-price">₹{p.oldPrice}</span>
                        )}
                        <span className="stock-tag">Stock: {p.stock ?? 0}</span>
                      </div>
                    </div>
                    <div className="product-info">
                      <p className="categories">
                        {p.categories?.join(", ") || "—"}
                      </p>
                      <div className="product-flags">
                        {p.isNew && <span className="flag new">New</span>}
                        {p.isFeatured && (
                          <span className="flag featured">Featured</span>
                        )}
                        {p.isTrending && (
                          <span className="flag trending">Trending</span>
                        )}
                      </div>
                    </div>
                    <div className="admin-row-actions"><button
                      className="btn-secondary product-view-btn"
                      disabled={p.sample}
                      onClick={() => openProductDetail(p)}
                    >
                      View & edit
                    </button>
                    <button
                      className="btn-danger icon-btn"
                      aria-label={`Delete ${p.title}`}
                      disabled={p.sample}
                      onClick={() => setConfirmation({ title: "Delete product?", label: "Delete product", detail: "This removes the product from the storefront.", run: () => deleteProduct(p._id) })}
                    >
                      Delete
                    </button>
                    </div>
                  </div>
                ))}
                {filteredProducts.length === 0 && (
                  <div className="empty-state">No products found.</div>
                )}
              </div>
            </div>
          )}

          {/* ── PRODUCT DETAILS / EDIT ── */}
          {activeTab === "product-detail" &&
            selectedProduct &&
            productDraft && (
              <div className="product-detail-view">
                <div className="product-detail-header">
                  <button
                    className="back-button"
                    onClick={() => goToTab("products")}
                  >
                    ← Back to products
                  </button>
                  <div>
                    <span className="order-id">
                      PRODUCT-{selectedProduct._id.slice(-6)}
                    </span>
                    <h3>{selectedProduct.title}</h3>
                  </div>
                  <span className="price-tag">
                    ₹
                    {Number(selectedProduct.price || 0).toLocaleString("en-IN")}
                  </span>
                </div>

                <form
                  className="product-edit-layout"
                  onSubmit={saveProductChanges}
                >
                  <aside className="product-preview-panel">
                    {productDraft.img ? (
                      <img src={productDraft.img} alt={productDraft.title} />
                    ) : (
                      <div className="product-preview-empty">No image</div>
                    )}
                  </aside>
                  <div className="admin-form product-edit-form">
                    <div className="form-section">
                      <h3>Product information</h3>
                      <div className="form-grid">
                        <label className="admin-field span-2">
                          <span>Product title</span>
                          <input
                            className="form-input"
                            value={productDraft.title}
                            onChange={(e) =>
                              setProductDraft({
                                ...productDraft,
                                title: e.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="admin-field span-2">
                          <span>Description</span>
                          <textarea
                            className="form-input"
                            rows={4}
                            value={productDraft.description || ""}
                            onChange={(e) =>
                              setProductDraft({
                                ...productDraft,
                                description: e.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="admin-field">
                          <span>Price (₹)</span>
                          <input
                            className="form-input"
                            type="number"
                            value={productDraft.price}
                            onChange={(e) =>
                              setProductDraft({
                                ...productDraft,
                                price: e.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="admin-field">
                          <span>Previous price (₹)</span>
                          <input
                            className="form-input"
                            type="number"
                            value={productDraft.oldPrice || ""}
                            onChange={(e) =>
                              setProductDraft({
                                ...productDraft,
                                oldPrice: e.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="admin-field">
                          <span>Stock quantity</span>
                          <input
                            className="form-input"
                            type="number"
                            value={productDraft.stock ?? ""}
                            onChange={(e) =>
                              setProductDraft({
                                ...productDraft,
                                stock: e.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="admin-field">
                          <span>Categories</span>
                          <input
                            className="form-input"
                            placeholder="Chandeliers, Pendant lights"
                            value={productDraft.categoriesText}
                            onChange={(e) =>
                              setProductDraft({
                                ...productDraft,
                                categoriesText: e.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="admin-field span-2">
                          <span>Sizes (name:price:stock)</span>
                          <input
                            className="form-input"
                            placeholder="Small:1999:4, Large:2499:2"
                            value={productDraft.sizesText}
                            onChange={(e) =>
                              setProductDraft({
                                ...productDraft,
                                sizesText: e.target.value,
                              })
                            }
                          />
                        </label>
                      </div>
                    </div>
                    <div className="form-section">
                      <h3>Product photos</h3>
                      <p className="form-hint">Paste image URLs. Use portrait photos at 1500 × 2000 px in WebP or JPG. The main photo appears first in the store.</p>
                      <div className="form-grid">
                        {["img", "img2", "img3", "img4"].map((key, index) => (
                          <label key={key} className="admin-field">
                            <span>{productPhotoLabels[index]}</span>
                            <input
                              className="form-input"
                              placeholder="https://…"
                              value={productDraft[key] || ""}
                              onChange={(e) =>
                                setProductDraft({
                                  ...productDraft,
                                  [key]: e.target.value,
                                })
                              }
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                    <MetaFields value={productDraft} onChange={setProductDraft} fallback={productDraft} />
                    <div className="form-section">
                      <div className="recommendation-heading">
                        <div>
                          <h3>You may also like</h3>
                          <p className="form-hint">
                            Choose up to 8 products to show on this product
                            page.
                          </p>
                        </div>
                        <span className="recommendation-count">
                          {(productDraft.recommendedProducts || []).length}/8
                          selected
                        </span>
                      </div>
                      <label className="admin-field admin-field-search">
                        <span>Search products to recommend</span>
                        <input
                          className="recommendation-search"
                          value={editRecommendationSearch}
                          onChange={(e) =>
                            setEditRecommendationSearch(e.target.value)
                          }
                        />
                      </label>
                      <div className="recommendation-picker">
                        {products
                          .filter(
                            (item) =>
                              item._id !== selectedProduct._id &&
                              item.title
                                ?.toLowerCase()
                                .includes(
                                  editRecommendationSearch.toLowerCase(),
                                ),
                          )
                          .map((item) => {
                            const checked = (
                              productDraft.recommendedProducts || []
                            ).some((rec) => (rec._id || rec) === item._id);
                            return (
                              <label
                                key={item._id}
                                className={`recommendation-option ${checked ? "selected" : ""}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={
                                    !checked &&
                                    (productDraft.recommendedProducts || [])
                                      .length >= 8
                                  }
                                  onChange={() =>
                                    setProductDraft({
                                      ...productDraft,
                                      recommendedProducts: checked
                                        ? (
                                            productDraft.recommendedProducts ||
                                            []
                                          ).filter(
                                            (rec) =>
                                              (rec._id || rec) !== item._id,
                                          )
                                        : [
                                            ...(productDraft.recommendedProducts ||
                                              []),
                                            item._id,
                                          ].slice(0, 8),
                                    })
                                  }
                                />
                                <span>{item.title}</span>
                              </label>
                            );
                          })}
                      </div>
                    </div>
                    <div className="form-section product-flags-editor">
                      <label>
                        <input
                          type="checkbox"
                          checked={Boolean(productDraft.isNew)}
                          onChange={(e) =>
                            setProductDraft({
                              ...productDraft,
                              isNew: e.target.checked,
                            })
                          }
                        />{" "}
                        New arrival
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={Boolean(productDraft.isFeatured)}
                          onChange={(e) =>
                            setProductDraft({
                              ...productDraft,
                              isFeatured: e.target.checked,
                            })
                          }
                        />{" "}
                        Featured
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={Boolean(productDraft.isTrending)}
                          onChange={(e) =>
                            setProductDraft({
                              ...productDraft,
                              isTrending: e.target.checked,
                            })
                          }
                        />{" "}
                        Trending
                      </label>
                    </div>
                    <div className="form-actions">
                      <button className="btn-primary" type="submit">
                        Save changes
                      </button>
                      <button
                        className="btn-secondary"
                        type="button"
                        onClick={() => goToTab("products")}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}

          {/* ── ADD PRODUCT ── */}
          {activeTab === "add" && (
            <div className="section-view">
              <form className="admin-form product-add-form" onSubmit={handleAddProduct}>
                <div className="form-section product-import-panel">
                  <div>
                    <h3>Import products from Excel</h3>
                    <p className="form-hint">
                      Download the sample first, fill the Products sheet, then
                      upload it here. Product recommendations can use titles or
                      product IDs.
                    </p>
                  </div>
                  <div className="import-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={downloadProductImportTemplate}
                    >
                      Download sample Excel
                    </button>
                    <label
                      className={`btn-primary import-file-button ${importingProducts ? "is-loading" : ""}`}
                    >
                      {importingProducts ? "Importing..." : "Import Excel"}
                      <input
                        type="file"
                        accept=".xlsx,.xls"
                        disabled={importingProducts}
                        onChange={handleProductImport}
                      />
                    </label>
                  </div>
                </div>
                <div className="form-section">
                  <h3>Product information</h3>
                  <div className="form-grid">
                    <label className="admin-field span-2">
                      <span>Product title (required)</span>
                      <input
                        className="form-input"
                        value={newProduct.title}
                        onChange={(e) =>
                          setNewProduct({ ...newProduct, title: e.target.value })
                        }
                      />
                    </label>
                    <label className="admin-field span-2">
                      <span>Description</span>
                      <textarea
                        className="form-input"
                        rows={4}
                        value={newProduct.description}
                        onChange={(e) =>
                          setNewProduct({
                            ...newProduct,
                            description: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="admin-field">
                      <span>Price (₹, required)</span>
                      <input
                        className="form-input"
                        type="number"
                        value={newProduct.price}
                        onChange={(e) =>
                          setNewProduct({ ...newProduct, price: e.target.value })
                        }
                      />
                    </label>
                    <label className="admin-field">
                      <span>Previous price (₹)</span>
                      <input
                        className="form-input"
                        type="number"
                        value={newProduct.oldPrice}
                        onChange={(e) =>
                          setNewProduct({
                            ...newProduct,
                            oldPrice: e.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="admin-field">
                      <span>Stock quantity</span>
                      <input
                        className="form-input"
                        type="number"
                        value={newProduct.stock}
                        onChange={(e) =>
                          setNewProduct({ ...newProduct, stock: e.target.value })
                        }
                      />
                    </label>
                    <label className="admin-field">
                      <span>Categories</span>
                      <input
                        className="form-input"
                        placeholder="Chandeliers, Pendant lights"
                        value={newProduct.categories}
                        onChange={(e) =>
                          setNewProduct({
                            ...newProduct,
                            categories: e.target.value,
                          })
                        }
                      />
                    </label>
                  </div>
                </div>

                <div className="form-section">
                  <h3>Product photos</h3>
                  <p className="form-hint">Paste image URLs. Use portrait photos at 1500 × 2000 px in WebP or JPG. The main photo appears first in the store.</p>
                  <div className="form-grid">
                    {["img", "img2", "img3", "img4"].map((key, i) => (
                      <label key={key} className="admin-field">
                        <span>{productPhotoLabels[i]}</span>
                        <input
                          className="form-input"
                          placeholder="https://…"
                          value={newProduct[key]}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              [key]: e.target.value,
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <div className="form-section">
                  <h3>Sizes</h3>
                  {sizeRows.map((row, i) => (
                    <div key={i} className="size-row">
                      <label className="admin-field">
                        <span>Size name</span>
                        <input
                          className="form-input"
                          placeholder="Small"
                          value={row.name}
                          onChange={(e) => {
                            const u = [...sizeRows];
                            u[i].name = e.target.value;
                            setSizeRows(u);
                          }}
                        />
                      </label>
                      <label className="admin-field">
                        <span>Size price (₹)</span>
                        <input
                          className="form-input"
                          type="number"
                          value={row.price}
                          onChange={(e) => {
                            const u = [...sizeRows];
                            u[i].price = e.target.value;
                            setSizeRows(u);
                          }}
                        />
                      </label>
                      <label className="admin-field">
                        <span>Size stock (optional)</span>
                        <input
                          className="form-input"
                          type="number"
                          min="0"
                          value={row.stock}
                          onChange={(e) => {
                            const u = [...sizeRows];
                            u[i].stock = e.target.value;
                            setSizeRows(u);
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className="btn-danger icon-btn"
                        aria-label={"Remove size " + (i + 1)}
                        onClick={() =>
                          setSizeRows(sizeRows.filter((_, j) => j !== i))
                        }
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() =>
                      setSizeRows([
                        ...sizeRows,
                        { name: "", price: "", stock: "" },
                      ])
                    }
                  >
                    + Add Size
                  </button>
                </div>

                <MetaFields value={newProduct} onChange={setNewProduct} fallback={newProduct} />
                <div className="form-section">
                  <div className="recommendation-heading">
                    <div>
                      <h3>You may also like</h3>
                      <p className="form-hint">
                        Choose up to 8 existing products to show on this product
                        page.
                      </p>
                    </div>
                    <span className="recommendation-count">
                      {newProductRecommendations.length}/8 selected
                    </span>
                  </div>
                  <label className="admin-field admin-field-search">
                    <span>Search products to recommend</span>
                    <input
                      className="recommendation-search"
                      value={addRecommendationSearch}
                      onChange={(e) => setAddRecommendationSearch(e.target.value)}
                    />
                  </label>
                  <div className="recommendation-picker">
                    {products
                      .filter((item) =>
                        item.title
                          ?.toLowerCase()
                          .includes(addRecommendationSearch.toLowerCase()),
                      )
                      .map((item) => {
                        const checked = newProductRecommendations.includes(
                          item._id,
                        );
                        return (
                          <label
                            key={item._id}
                            className={`recommendation-option ${checked ? "selected" : ""}`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={
                                !checked &&
                                newProductRecommendations.length >= 8
                              }
                              onChange={() =>
                                setNewProductRecommendations(
                                  checked
                                    ? newProductRecommendations.filter(
                                        (id) => id !== item._id,
                                      )
                                    : [
                                        ...newProductRecommendations,
                                        item._id,
                                      ].slice(0, 8),
                                )
                              }
                            />
                            <span>{item.title}</span>
                          </label>
                        );
                      })}
                    {!products.length && (
                      <p className="form-hint">
                        Load the Products section first to choose
                        recommendations.
                      </p>
                    )}
                  </div>
                </div>

                <div className="form-section">
                  <h3>Product labels</h3>
                  <div className="checkbox-row">
                    {[
                      ["isNew", "New Arrival"],
                      ["isFeatured", "Featured"],
                      ["isTrending", "Trending"],
                    ].map(([key, label]) => (
                      <label key={key} className="checkbox-label">
                        <input
                          type="checkbox"
                          checked={newProduct[key]}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              [key]: e.target.checked,
                            })
                          }
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn-primary">
                    Add Product
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => goToTab("products")}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ── BLOG MANAGER ── */}
          {activeTab === "blog" && (
            <div className="section-view">
              <div className="section-controls">
                <input type="search" className="search-input" aria-label="Search blog posts" placeholder="Search posts…"
                  value={blogQuery} onChange={(event) => setBlogQuery(event.target.value)} />
                <button
                  className="btn-primary"
                  onClick={() => {
                    setEditingBlog(null);
                    setBlogForm(emptyBlog);
                    goToTab("blog-editor");
                  }}
                >
                  + New Post
                </button>
              </div>
              <form className="section-controls" onSubmit={loadBlogDrafts}>
                <input type="password" className="search-input" aria-label="Storefront settings key"
                  placeholder="Storefront settings key" required value={blogAccessKey}
                  onChange={(event) => setBlogAccessKey(event.target.value)} />
                <button className="btn-secondary" disabled={loading}>Load drafts</button>
              </form>
              <AdminListPagination list={blogList} label="blog posts" />
              <div className="blogs-list">
                {blogList.rows.map((blog) => (
                  <div key={blog._id} className="blog-row">
                    {blog.coverImg && (
                      <img
                        src={blog.coverImg}
                        alt={blog.title}
                        className="blog-thumb"
                      />
                    )}
                    <div className="blog-row-info">
                      <h4>{blog.title}</h4>
                      <p>{blog.excerpt}</p>
                      <span className="blog-date">
                        {blog.isPublished ? "Published" : "Draft"} · {formatDate(blog.createdAt)}
                      </span>
                    </div>
                    <div className="blog-row-actions">
                      <button
                        className="btn-secondary icon-btn"
                        disabled={blog.sample}
                      onClick={() => editBlog(blog)}
                      >
                        ✏️
                      </button>
                      <button
                        className="btn-danger icon-btn"
                        disabled={blog.sample}
                      onClick={() => setConfirmation({ title: "Delete blog post?", label: "Delete post", detail: "This removes the article from the blog.", run: () => deleteBlog(blog._id) })}
                      >
                        🗑
                      </button>
                    </div>
                  </div>
                ))}
                {visibleBlogs.length === 0 && (
                  <div className="empty-state">
                    No blog posts yet. Create your first post!
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── BLOG EDITOR ── */}
          {activeTab === "blog-editor" && (
            <div className="section-view">
              <form className="admin-form" onSubmit={handleBlogSubmit}>
                <div className="form-section">
                  <h3>{editingBlog ? "Edit Post" : "New Blog Post"}</h3>
                  <div className="form-grid">
                    <input
                      className="form-input span-2"
                      placeholder="Post Title *"
                      value={blogForm.title}
                      onChange={(e) =>
                        setBlogForm({ ...blogForm, title: e.target.value })
                      }
                    />
                    <input
                      className="form-input span-2"
                      placeholder="Short excerpt (shown in listing)"
                      value={blogForm.excerpt}
                      onChange={(e) =>
                        setBlogForm({ ...blogForm, excerpt: e.target.value })
                      }
                    />
                    <input
                      className="form-input"
                      placeholder="Cover Image URL"
                      value={blogForm.coverImg}
                      onChange={(e) =>
                        setBlogForm({ ...blogForm, coverImg: e.target.value })
                      }
                    />
                    <input
                      className="form-input"
                      placeholder="Author Name"
                      value={blogForm.author}
                      onChange={(e) =>
                        setBlogForm({ ...blogForm, author: e.target.value })
                      }
                    />
                    <input
                      className="form-input span-2"
                      placeholder="Tags (comma-separated)"
                      value={blogForm.tags}
                      onChange={(e) =>
                        setBlogForm({ ...blogForm, tags: e.target.value })
                      }
                    />
                  </div>
                  {blogForm.coverImg && (
                    <div className="cover-preview">
                      <img src={blogForm.coverImg} alt="Cover Preview" />
                    </div>
                  )}
                </div>

                <div className="form-section">
                  <h3>Related products</h3>
                  <input className="recommendation-search" type="search" aria-label="Find related products"
                    placeholder="Find a product by name" value={blogProductSearch}
                    onChange={event => setBlogProductSearch(event.target.value)} />
                  <div className="recommendation-picker">
                    {products.filter(p => p.title.toLowerCase().includes(blogProductSearch.trim().toLowerCase())).map(p => {
                      const checked = blogForm.relatedProducts.includes(p._id);
                      return <label key={p._id} className={`recommendation-option ${checked ? "selected" : ""}`}>
                        <input type="checkbox" checked={checked} disabled={!checked && blogForm.relatedProducts.length >= 8}
                          onChange={() => setBlogForm(form => ({ ...form, relatedProducts: checked
                            ? form.relatedProducts.filter(id => id !== p._id) : [...form.relatedProducts, p._id] }))} />
                        {p.title}
                      </label>;
                    })}
                  </div>
                  <small>{blogForm.relatedProducts.length} of 8 selected</small>
                </div>
                <div className="form-section">
                  <h3>Article Content</h3>
                  <p className="form-hint">
                    Use blank lines to separate paragraphs. Plain text is fully
                    supported.
                  </p>
                  <textarea
                    className="form-input blog-textarea"
                    rows={20}
                    placeholder="Write your article content here..."
                    value={blogForm.content}
                    onChange={(e) =>
                      setBlogForm({ ...blogForm, content: e.target.value })
                    }
                  />
                </div>

<div className="form-section">
  <h3>Search Engine Optimization (SEO)</h3>
  <p className="form-hint">
    Customize how this article appears in Google search results.
    Leave fields blank to use the article title and excerpt.
  </p>

  <div className="form-grid">
    <input
      className="form-input span-2"
      placeholder="SEO Title (recommended: 50–60 characters)"
      value={blogForm.seoTitle}
      onChange={(e) =>
        setBlogForm({ ...blogForm, seoTitle: e.target.value })
      }
    />

    <textarea
      className="form-input span-2"
      rows={4}
      placeholder="SEO Description (recommended: 150–160 characters)"
      value={blogForm.seoDescription}
      onChange={(e) =>
        setBlogForm({ ...blogForm, seoDescription: e.target.value })
      }
    />
    <label>Blog Slug *</label>
  <input
    type="text"
    className="form-input span-2"
    value={blogForm.slug}
    onChange={(e) =>
      setBlogForm((prev) => ({
        ...prev,
        slug: e.target.value.trim().toLowerCase().replace(/\s+/g, "-"),
      }))
    }
    placeholder="modern-lighting-design-trends"
    required
  />
  </div>
</div>

                <div className="form-section">
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={blogForm.isPublished}
                      onChange={(e) =>
                        setBlogForm({
                          ...blogForm,
                          isPublished: e.target.checked,
                        })
                      }
                    />
                    Published (visible on website)
                  </label>
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn-primary">
                    {editingBlog ? "Update Post" : "Publish Post"}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      goToTab("blog");
                      setEditingBlog(null);
                    }}
                  >
                    Back to Blog Manager
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ── TESTIMONIALS ── */}
          {activeTab === "testimonials" && (
            <div className="section-view">
              <div className="testimonials-layout">
                <div className="testimonials-form-panel">
                  <form
                    className="admin-form"
                    onSubmit={handleTestimonialSubmit}
                  >
                    <div className="form-section">
                      <h3>Add Testimonial</h3>
                      <div className="form-grid">
                        <input
                          className="form-input span-2"
                          placeholder="Customer Name *"
                          value={testimonialForm.name}
                          onChange={(e) =>
                            setTestimonialForm({
                              ...testimonialForm,
                              name: e.target.value,
                            })
                          }
                        />
                        <input
                          className="form-input"
                          placeholder="Role / Title"
                          value={testimonialForm.role}
                          onChange={(e) =>
                            setTestimonialForm({
                              ...testimonialForm,
                              role: e.target.value,
                            })
                          }
                        />
                        <select
                          className="form-input"
                          value={testimonialForm.rating}
                          onChange={(e) =>
                            setTestimonialForm({
                              ...testimonialForm,
                              rating: Number(e.target.value),
                            })
                          }
                        >
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>
                              {n} Stars
                            </option>
                          ))}
                        </select>
                        <input
                          className="form-input span-2"
                          placeholder="Avatar Image URL (optional)"
                          value={testimonialForm.avatar}
                          onChange={(e) =>
                            setTestimonialForm({
                              ...testimonialForm,
                              avatar: e.target.value,
                            })
                          }
                        />
                        <textarea
                          className="form-input span-2"
                          rows={5}
                          placeholder="Customer review *"
                          value={testimonialForm.comment}
                          onChange={(e) =>
                            setTestimonialForm({
                              ...testimonialForm,
                              comment: e.target.value,
                            })
                          }
                        />
                        <label className="checkbox-label span-2">
                          <input
                            type="checkbox"
                            checked={testimonialForm.isFeatured}
                            onChange={(e) =>
                              setTestimonialForm({
                                ...testimonialForm,
                                isFeatured: e.target.checked,
                              })
                            }
                          />
                          Show this review in Client Feedback on the homepage
                        </label>
                      </div>
                      <div className="form-actions">
                        <button type="submit" className="btn-primary">
                          Add Testimonial
                        </button>
                      </div>
                    </div>
                  </form>
                </div>

                <div className="testimonials-list-panel">
                  <div className="list-panel-heading">
                    <h3>{visibleTestimonials.length} Reviews</h3>
                    <input className="search-input" type="search" aria-label="Search testimonials"
                      placeholder="Search testimonials…" value={testimonialQuery}
                      onChange={(event) => setTestimonialQuery(event.target.value)} />
                    <button
                      className="btn-secondary"
                      onClick={exportTestimonials}
                    >
                      Export Excel
                    </button>
                  </div>
                  <AdminListPagination list={testimonialList} label="testimonials" />
                  {testimonialList.rows.map((t) => (
                    <div key={t._id} className="testimonial-admin-card">
                      <div className="t-header">
                        {t.avatar ? (
                          <img
                            src={t.avatar}
                            alt={t.name}
                            className="t-avatar"
                          />
                        ) : (
                          <div className="t-avatar-placeholder">
                            {t.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <strong>{t.name}</strong>
                          <p>{t.role}</p>
                          <span className="t-stars">
                            {"⭐".repeat(t.rating)}
                          </span>
                        </div>
                      </div>
                      <p className="t-comment">"{t.comment}"</p>
                      <button
                        className="btn-danger icon-btn"
                        disabled={t.sample}
                      onClick={() => setConfirmation({ title: "Delete testimonial?", label: "Delete testimonial", detail: "This removes the testimonial from the storefront.", run: () => deleteTestimonial(t._id) })}
                      >
                        🗑 Delete
                      </button>
                    </div>
                  ))}
                  {visibleTestimonials.length === 0 && (
                    <div className="empty-state">No testimonials yet.</div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── NEWSLETTER ── */}
          {activeTab === "newsletter" && (
            <div className="section-view">
              {loading && <div className="loading-bar">Loading...</div>}
              <div className="newsletter-hero">
                <div>
                  <span className="newsletter-kicker">BE IN TOUCH WITH US</span>
                  <h3>Newsletter audience</h3>
                  <p>
                    Emails collected from the homepage form, ready for your next
                    update.
                  </p>
                </div>
                <div className="subscriber-count">
                  <strong>{subscribers.length}</strong>
                  <span>Subscribers</span>
                </div>
              </div>
              <div className="section-controls newsletter-controls">
                <input
                  className="search-input"
                  placeholder="Search subscriber email..."
                  value={subscriberSearch}
                  onChange={(e) => setSubscriberSearch(e.target.value)}
                />
                {subscriberSearch && (
                  <button
                    className="btn-secondary"
                    onClick={() => setSubscriberSearch("")}
                  >
                    Clear search
                  </button>
                )}
                <button className="btn-primary" onClick={exportSubscribers}>
                  Export Excel
                </button>
              </div>
              <AdminListPagination list={subscriberList} label="subscribers" />
              <div className="newsletter-table-card">
                <table>
                  <thead>
                    <tr>
                      <th>Subscriber</th>
                      <th>Joined</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {subscriberList.rows.map((subscriber) => (
                      <tr key={subscriber._id}>
                        <td>
                          <span className="subscriber-avatar">
                            {subscriber.email.charAt(0).toUpperCase()}
                          </span>
                          {subscriber.email}
                        </td>
                        <td>
                          {formatDate(
                            subscriber.subscribedAt || subscriber.createdAt,
                          )}
                        </td>
                        <td>
                          <button
                            className="btn-danger icon-btn"
                            disabled={subscriber.sample}
                      onClick={() => setConfirmation({ title: "Remove subscriber?", label: "Remove subscriber", detail: "This removes the email address from the subscriber list.", run: () => deleteSubscriber(subscriber._id) })}
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                    {!loading && filteredSubscribers.length === 0 && (
                      <tr>
                        <td colSpan={3} className="empty-row">
                          {subscribers.length
                            ? "No subscribers match your search."
                            : "No newsletter subscribers yet."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
      {confirmation && <AdminConfirm action={confirmation} onClose={() => setConfirmation(null)} />}
    </div>
  );
};

export default AdminPanel;
