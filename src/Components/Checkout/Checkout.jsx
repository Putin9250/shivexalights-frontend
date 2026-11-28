import React, { useRef, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { useAuth, useClerk, useUser } from "@clerk/clerk-react";
import { FiCreditCard, FiPackage, FiTruck } from "react-icons/fi";
import axios from "axios";
import { API_URL, API_UPLOAD_URL } from "../../config/api";
import { getCartLineKey, removePurchasedItems } from "../../redux/cartReducer";
import "./Checkout.scss";

const money = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0,
});

const fields = [
  { name: "name", label: "Full name", autoComplete: "name" },
  { name: "phoneNumber", label: "Phone number (10 digits)", type: "tel", autoComplete: "tel-national", inputMode: "numeric", digits: 10, pattern: "[0-9]{10}", title: "Enter a 10-digit phone number" },
  { name: "email", label: "Email address", type: "email", autoComplete: "email", wide: true },
  { name: "addressLine1", label: "Flat, house or building number and street", autoComplete: "shipping address-line1", wide: true },
  { name: "addressLine2", label: "Landmark (optional)", autoComplete: "shipping address-line2", optional: true, wide: true },
  { name: "locality", label: "Area or locality", autoComplete: "shipping address-level3" },
  { name: "city", label: "City", autoComplete: "shipping address-level2" },
  { name: "pin", label: "PIN code (6 digits)", autoComplete: "shipping postal-code", inputMode: "numeric", digits: 6, pattern: "[0-9]{6}", title: "Enter a 6-digit PIN code" },
];

const paymentMethods = [
  { id: "online", label: "Pay online", description: "Pay through Razorpay.", Icon: FiCreditCard },
  { id: "cod", label: "Cash on delivery", description: "Pay when your order arrives.", Icon: FiTruck },
];

let paymentScript;
function loadPaymentScript() {
  if (typeof window.Razorpay === "function") return Promise.resolve();
  if (!paymentScript) paymentScript = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      window.clearTimeout(timer);
      script.remove();
      reject(new Error("Payment service did not load."));
    };
    const timer = window.setTimeout(fail, 12000);
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      if (typeof window.Razorpay !== "function") return fail();
      window.clearTimeout(timer);
      resolve();
    };
    document.head.appendChild(script);
  }).catch((error) => { paymentScript = null; throw error; });
  return paymentScript;
}

function CheckoutItem({ item, selected, disabled, onToggle }) {
  const productId = item._id || item.documentId || item.id;
  const image = typeof item.img === "string" ? item.img : item.img?.url && API_UPLOAD_URL + item.img.url;
  return (
    <li className="checkout-item" data-selected={selected}>
      <label className="checkout-item-selection">
        <input type="checkbox" checked={selected} disabled={disabled} onChange={onToggle}
          aria-label={"Include " + item.title + (item.size ? ", size " + item.size : "") + " in this order"} />
      </label>
      <div className="checkout-photo">
        <FiPackage aria-hidden="true" />
        {image && <img src={image} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }} />}
      </div>
      <div className="checkout-item-details">
        {productId ? <Link to={"/product/" + productId}>{item.title}</Link> : <strong>{item.title}</strong>}
        <span>{[item.size, "Qty " + item.quantity, money.format(item.price) + " each"].filter(Boolean).join(" · ")}</span>
      </div>
      <strong className="checkout-line-total">{money.format(item.price * item.quantity)}</strong>
    </li>
  );
}

export default function Checkout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { openSignIn } = useClerk();
  const { getToken } = useAuth();
  const { user, isSignedIn, isLoaded } = useUser();
  const cartProducts = useSelector((state) => state.cart.products);
  const [excludedItems, setExcludedItems] = useState(() => new Set());
  const selectedProducts = cartProducts.filter((item) => !excludedItems.has(getCartLineKey(item)));
  const allSelected = selectedProducts.length === cartProducts.length;
  const totalPrice = selectedProducts.reduce((total, item) => total + item.price * item.quantity, 0);
  const itemCount = selectedProducts.reduce((total, item) => total + Number(item.quantity), 0);

  const [draft, setDraft] = useState({});
  const [method, setMethod] = useState("");
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const activeAttempt = useRef(false);
  const cashAttempt = useRef(null);

  const accountEmail = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || "";
  const delivery = { name: user?.fullName || "", email: accountEmail, city: "New Delhi", ...draft };

  function toggleItem(key) {
    setExcludedItems((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function finish() {
    activeAttempt.current = false;
    setPending("");
  }

  async function placeOrder(event) {
    event.preventDefault();
    if (activeAttempt.current || paymentReference || !isLoaded || !selectedProducts.length) return;
    if (!isSignedIn || !user) {
      openSignIn();
      return;
    }

    const { name, email, phoneNumber, addressLine1, addressLine2, locality, city, pin } = delivery;
    if (![name, email, phoneNumber, addressLine1, locality, city, pin].every((value) => value?.trim()) || !method) {
      setError("Enter your delivery details and choose a payment method.");
      return;
    }
    if (!/^[0-9]{10}$/.test(phoneNumber)) {
      setError("Enter a 10-digit phone number.");
      return;
    }
    if (!/^[0-9]{6}$/.test(pin)) {
      setError("Enter a 6-digit PIN code.");
      return;
    }

    const purchased = selectedProducts.map((item) => ({ key: getCartLineKey(item), quantity: Number(item.quantity) }));
    const products = selectedProducts.map((item) => ({
      id: item.id,
      documentId: item._id || item.documentId,
      title: item.title,
      quantity: item.quantity,
      price: item.price,
      img: item.img,
      size: item.size || null,
    }));
    const details = {
      name: name.trim(),
      email: email.trim(),
      phoneNumber: phoneNumber.trim(),
      address: [addressLine1, addressLine2, locality, city].map((value) => value?.trim()).filter(Boolean).join(", "),
      pin: pin.trim(),
      products,
      totalAmount: totalPrice,
    };

    async function authHeaders() {
      const token = await getToken();
      if (!token) throw new Error("Sign in again to complete checkout.");
      return { headers: { Authorization: "Bearer " + token } };
    }

    async function saveOrder(payment) {
      await axios.post(API_URL + "/orders", { data: { ...details, ...payment } }, await authHeaders());
      navigate("/order", { replace: true, state: { checkoutComplete: method } });
      dispatch(removePurchasedItems(purchased));
    }

    activeAttempt.current = true;
    setError("");
    setPending(method === "cod" ? "Placing order…" : "Opening payment…");

    try {
      if (method === "cod") {
        const fingerprint = JSON.stringify(details);
        if (cashAttempt.current?.fingerprint !== fingerprint) {
          cashAttempt.current = { fingerprint, paymentId: "COD_" + window.crypto.randomUUID() };
        }
        await saveOrder({ paymentId: cashAttempt.current.paymentId, orderStatus: "COD" });
        finish();
        return;
      }
      try {
        await loadPaymentScript();
      } catch {
        setError("Online payment is unavailable right now. Try again or choose cash on delivery.");
        finish();
        return;
      }

      const { data: order } = await axios.post(API_URL + "/orders/create-razorpay-order", {
        products, amount: Math.round(totalPrice * 100),
      }, await authHeaders());

      let paymentReceived = false;
      const razorpay = new window.Razorpay({
        key: order.key,
        amount: order.amount,
        currency: order.currency,
        name: "Shivexa Lighting",
        description: "Order Payment",
        order_id: order.id,
        prefill: { name: details.name, email: details.email, contact: details.phoneNumber },
        theme: { color: "#080808" },
        handler: async (response) => {
          if (paymentReceived) return;
          paymentReceived = true;
          setPending("Saving order…");
          try {
            await saveOrder({
              paymentId: response.razorpay_payment_id,
              paymentOrderId: order.id,
              paymentSignature: response.razorpay_signature,
            });
          } catch {
            setPaymentReference(response.razorpay_payment_id || order.id);
          } finally {
            finish();
          }
        },
        modal: { ondismiss: () => { if (!paymentReceived) finish(); } },
      });
      setPending("Awaiting payment…");
      razorpay.open();
    } catch (problem) {
      setError(problem.response?.data?.error || "We couldn’t complete checkout. Review your cart and try again.");
      finish();
    }
  }

  if (!cartProducts.length) {
    return (
      <main className="checkout-page checkout-empty">
        <h1>Your cart is empty</h1>
        <Link to="/collection" className="checkout-submit">Browse lighting</Link>
      </main>
    );
  }

  const action = !isLoaded ? "Loading account…" : !isSignedIn ? "Sign in to continue" :
    method === "online" ? "Pay " + money.format(totalPrice) : "Place order";

  return (
    <main className="checkout-page">
      <h1>Checkout</h1>
      <form className="checkout-grid" onSubmit={placeOrder}>
        <div className="checkout-details">
          <fieldset className="checkout-card" disabled={Boolean(pending)}>
            <legend>Delivery address</legend>
            <p className="checkout-delivery-note">We deliver in New Delhi. For another location, <Link to="/contact">contact us</Link>.</p>
            <div className="checkout-field-grid">
              {fields.map(({ name, label, optional, wide, digits, type = "text", ...inputProps }) => (
                <label className={wide ? "checkout-field-wide" : undefined} key={name}>
                  <span>{label}</span>
                  <input name={name} value={delivery[name] ?? ""} onChange={(event) => {
                    const value = digits ? event.target.value.replace(/\D/g, "") : event.target.value;
                    if (digits && value.length > digits) return;
                    setDraft((current) => ({ ...current, [name]: value }));
                    setError("");
                  }} type={type} required={!optional} {...inputProps} />
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="checkout-card" disabled={Boolean(pending)}>
            <legend>Payment method</legend>
            <div className="checkout-payment-options">
              {paymentMethods.map(({ id, label, description, Icon }) => (
                <label className="checkout-payment-option" key={id}>
                  <input type="radio" name="paymentMethod" value={id} checked={id === method} required onChange={() => {
                    setMethod(id);
                    setError("");
                  }} />
                  <Icon aria-hidden="true" />
                  <span><strong>{label}</strong><small>{description}</small></span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <section className="checkout-card checkout-summary" aria-labelledby="checkout-summary-title">
          <div className="checkout-summary-heading">
            <h2 id="checkout-summary-title">Order summary</h2>
            <span>{itemCount} {itemCount === 1 ? "item" : "items"} selected</span>
          </div>
          <div className="checkout-selection-bar">
            <label>
              <input type="checkbox" checked={allSelected} disabled={Boolean(pending)}
                ref={(input) => { if (input) input.indeterminate = !allSelected && selectedProducts.length > 0; }}
                onChange={() => setExcludedItems(allSelected ? new Set(cartProducts.map(getCartLineKey)) : new Set())} />
              Select all
            </label>
            <span>Unchecked items stay in your cart.</span>
          </div>
          <ul className="checkout-items">
            {cartProducts.map((item) => {
              const key = getCartLineKey(item);
              return <CheckoutItem key={key} item={item} selected={!excludedItems.has(key)}
                disabled={Boolean(pending)} onToggle={() => toggleItem(key)} />;
            })}
          </ul>
          <dl className="checkout-totals">
            <div><dt>Subtotal</dt><dd>{money.format(totalPrice)}</dd></div>
            <div><dt>Shipping</dt><dd>{selectedProducts.length ? "Free" : "—"}</dd></div>
            <div className="checkout-total"><dt>Order total</dt><dd>{money.format(totalPrice)}</dd></div>
          </dl>
          {!selectedProducts.length && <p className="checkout-selection-note" role="status">Select at least one item to place an order.</p>}
          {error && <p className="checkout-error" role="alert">{error}</p>}
          {paymentReference && <p className="checkout-error" role="alert">
            Your payment was reported successful, but we couldn’t confirm the order. Please <Link to="/contact">contact us</Link> with reference <strong>{paymentReference}</strong> before trying again.
          </p>}
          <button className="checkout-submit" type="submit" formNoValidate={!isSignedIn} disabled={Boolean(pending) || !isLoaded || Boolean(paymentReference) || !selectedProducts.length}>
            {pending || action}
          </button>
          {pending && <span role="status" className="checkout-status">{pending}</span>}
        </section>
      </form>
    </main>
  );
}
