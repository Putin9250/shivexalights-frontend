import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth, useUser, SignInButton } from "@clerk/clerk-react";
import { Link, useLocation } from "react-router-dom";
import { FiPackage, FiMessageCircle } from "react-icons/fi";
import { API_URL, API_UPLOAD_URL } from "../../config/api";
import "./Order.scss";

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 });

function OrderReceipt({ order }) {
  const placed = new Date(order.createdAt);
  const reference = `ORD-${order._id.slice(-6)}-${placed.getDate()}${placed.getMonth()+1}${placed.getFullYear()}`;
  const cash = order.orderStatus === "COD" || order.paymentId?.startsWith("COD_");
  const status = order.orderStatus === "COD" ? "Order placed" : order.orderStatus;
  return <article className="purchase-receipt">
    <header><div><time>{placed.toLocaleDateString("en-IN", {day:"numeric", month:"long", year:"numeric"})}</time>
      <h2>Order #{order._id.slice(-6).toUpperCase()}</h2></div>
      {status && <span className="purchase-status" data-status={status.toLowerCase()}>{status.toLowerCase()}</span>}
    </header>
    <ul>{order.products?.map((item, index) => {
      const id = item.productId || item._id || item.id || item.documentId;
      const image = item.img || item.image;
      const src = typeof image === "string" ? image : image?.url && API_UPLOAD_URL + image.url;
      return <li key={index}><div className="purchase-photo"><FiPackage aria-hidden="true" />{src && <img src={src} alt="" loading="lazy" onError={e => { e.currentTarget.hidden = true; }} />}</div>
        <div className="purchase-item-copy">{id ? <Link to={`/product/${id}`}>{item.title}</Link> : <strong>{item.title}</strong>}
          <small>{[item.size, `Qty ${item.quantity}`, Number(item.quantity) > 1 && money.format(item.price) + " each"].filter(Boolean).join(" · ")}</small>
        <b>{money.format(item.price * item.quantity)}</b></div></li>;
    })}</ul>
    <div className="purchase-total"><span>Order total</span><strong>{money.format(order.totalAmount)}</strong></div>
    <details className="purchase-delivery"><summary>Delivery &amp; payment details</summary><dl>
      <div><dt>Delivery address</dt><dd>{[order.address, order.pin].filter(Boolean).join(", ") || "—"}</dd></div>
      {order.phoneNumber && <div><dt>Phone</dt><dd>{order.phoneNumber}</dd></div>}
      {cash && <div><dt>Payment method</dt><dd>Cash on delivery</dd></div>}
      {order.paymentId && <div><dt>Payment reference</dt><dd>{order.paymentId}</dd></div>}
      <div><dt>Order reference</dt><dd>{reference}</dd></div>
    </dl></details>
  </article>;
}

export default function Orders() {
  const checkoutComplete = useLocation().state?.checkoutComplete;
  const { user, isSignedIn, isLoaded } = useUser();
  const { getToken } = useAuth();
  const userId = isSignedIn && user?.id;
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!userId) { setResult(null); return; }
    const controller = new AbortController();
    getToken().then((token) => {
      if (!token) throw new Error("Sign-in required.");
      return axios.get(API_URL + "/orders/user/" + encodeURIComponent(userId), {
        signal: controller.signal, headers: { Authorization: "Bearer " + token },
      });
    })
      .then(({data}) => { if (!controller.signal.aborted) setResult({userId, orders:data || []}); })
      .catch(() => { if (!controller.signal.aborted) setResult({userId, error:true}); });
    return () => controller.abort();
  }, [userId, attempt, getToken]);

  const pending = !isLoaded || (isSignedIn && result?.userId !== userId);
  return <main className="purchase-history"><header className="purchase-heading"><h1>My orders</h1></header>
    {checkoutComplete && <p className="purchase-confirmation" role="status">
      {checkoutComplete === "online" ? "Payment received. Your order has been placed." : "Your order has been placed. Pay when it arrives."}
    </p>}
    {pending ? <p role="status">Loading your orders…</p> : !isSignedIn || result?.error || !result?.orders?.length ?
      <section className="purchase-state"><FiPackage aria-hidden="true" /><div>
        <h2>{!isSignedIn ? "Sign in to view your orders" : result?.error ? "Your orders couldn’t be loaded" : "No orders yet"}</h2>
        <p>{!isSignedIn ? "Use the account you ordered with to see your items and delivery details." : result?.error ? "Try loading your order history again." : "Your purchases will appear here after checkout."}</p>
        {!isSignedIn ? <SignInButton mode="modal"><button>Sign in</button></SignInButton> : result?.error ?
          <button onClick={() => { setResult(null); setAttempt(n => n+1); }}>Try again</button> : <Link className="purchase-action" to="/collection">Browse lighting</Link>}
      </div></section> : result.orders.map(order => <OrderReceipt key={order._id} order={order} />)}
    <div className="purchase-help"><FiMessageCircle aria-hidden="true" /><span>Need help with an order?</span><Link to="/contact">Contact us</Link></div>
  </main>;
}
