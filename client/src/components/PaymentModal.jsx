import { useState } from "react";
import api, { getErrorMessage } from "../api.js";
import { formatPrice } from "../utils.js";

// Test payment popup (used when PAYMENT_MODE=mock on the server).
// It follows the same steps as a real gateway: order -> pay -> confirm.
export default function PaymentModal({ order, onSuccess, onClose }) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const pay = async (success) => {
    setError("");
    setProcessing(true);

    try {
      // Fake a short delay, like a real payment
      await new Promise((resolve) => setTimeout(resolve, 1200));
      await api.post("/payments/confirm-mock", {
        orderId: order.orderId,
        success,
      });
      onSuccess();
    } catch (err) {
      setError(getErrorMessage(err));
      setProcessing(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal card" role="dialog" aria-modal="true" aria-label="Payment">
        <h2>Complete your payment</h2>
        <p className="muted">Test mode: no real money is charged.</p>

        <div className="pay-summary">
          <div>
            <span className="muted">Course</span>
            <strong>{order.courseTitle}</strong>
          </div>
          <div>
            <span className="muted">Amount</span>
            <strong>{formatPrice(order.amount)}</strong>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <button
          className="btn btn-block"
          onClick={() => pay(true)}
          disabled={processing}
        >
          {processing ? "Processing..." : `Pay ${formatPrice(order.amount)}`}
        </button>

        <button
          className="btn btn-outline btn-block pay-fail"
          onClick={() => pay(false)}
          disabled={processing}
        >
          Simulate failed payment
        </button>

        <button className="link-button" onClick={onClose} disabled={processing}>
          Cancel
        </button>
      </div>
    </div>
  );
}